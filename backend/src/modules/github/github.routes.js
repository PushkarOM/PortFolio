import express from 'express';

const router = express.Router();

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour, streak/stars change slowly
const FETCH_TIMEOUT_MS = 6000;
const USER_AGENT = 'PushkarOS-Portfolio/1.0';
let cache = { data: null, expiresAt: 0 };

// fetch() with a hard timeout so a slow/hanging GitHub API can't hang this route.
async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Compute contribution streak from GitHub's public contribution calendar page.
 * Handles the current <td data-date="YYYY-MM-DD" data-level="0..4"> markup
 * as well as legacy <rect data-date="..." data-count="..."> elements.
 * Returns a formatted string like "14d" or null on failure.
 */
async function computeStreak(username) {
  try {
    const res = await fetchWithTimeout(
      `https://github.com/users/${username}/contributions`,
      { headers: { 'User-Agent': USER_AGENT } }
    );
    if (!res.ok) {
      console.warn(`Streak page returned HTTP ${res.status}`);
      return null;
    }

    const html = await res.text();
    const cellRegex = /<(?:td|rect)\b[^>]*>/g;
    const dateRegex = /\bdata-date="(\d{4}-\d{2}-\d{2})"/;
    const levelRegex = /\bdata-level="(\d+)"/;
    const countRegex = /\bdata-count="(\d+)"/;

    const activeDates = new Set();
    let totalDays = 0;
    let cell;
    while ((cell = cellRegex.exec(html)) !== null) {
      const tag = cell[0];
      const dateMatch = dateRegex.exec(tag);
      if (!dateMatch) continue;

      const levelMatch = levelRegex.exec(tag);
      const countMatch = countRegex.exec(tag);
      if (!levelMatch && !countMatch) continue;

      totalDays++;
      const isActive = levelMatch
        ? parseInt(levelMatch[1], 10) > 0
        : parseInt(countMatch[1], 10) > 0;
      if (isActive) activeDates.add(dateMatch[1]);
    }

    if (totalDays === 0) return null;

    // Walk backward from today; allow a 1-day grace period if today has no commits yet
    const toISO = (d) => d.toISOString().slice(0, 10);
    const today = new Date();
    const todayStr = toISO(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = toISO(yesterday);

    let cursor = activeDates.has(todayStr)
      ? today
      : activeDates.has(yesterdayStr)
        ? yesterday
        : null;

    if (!cursor) return '0d';

    let streak = 0;
    while (true) {
      const dateStr = toISO(cursor);
      if (!activeDates.has(dateStr)) break;
      streak++;
      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() - 1);
    }

    return `${streak}d`;
  } catch (err) {
    console.warn('Streak computation failed:', err.message);
    return null;
  }
}

async function fetchTotalStars(username, headers) {
  let stars = 0;
  const maxPages = 5;

  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchWithTimeout(
      `https://api.github.com/users/${username}/repos?per_page=100&page=${page}`,
      { headers }
    );
    if (!res.ok) throw new Error(`Failed to fetch GitHub repos (HTTP ${res.status})`);

    const reposData = await res.json();
    if (!Array.isArray(reposData)) throw new Error('Unexpected GitHub repos payload');

    for (const repo of reposData) {
      stars += repo.stargazers_count || 0;
    }

    if (reposData.length < 100) break;
  }

  return stars;
}

router.get('/', async (req, res) => {
  if (cache.data && Date.now() < cache.expiresAt) {
    return res.json(cache.data);
  }

  try {
    const username = process.env.GITHUB_USERNAME || 'PushkarOM';
    const headers = {
      'User-Agent': USER_AGENT,
      'Accept': 'application/vnd.github+json',
      ...(process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {}),
    };

    const [userRes, stars, streakStr] = await Promise.all([
      fetchWithTimeout(`https://api.github.com/users/${username}`, { headers }),
      fetchTotalStars(username, headers),
      computeStreak(username),
    ]);

    if (!userRes.ok) throw new Error(`Failed to fetch GitHub user (HTTP ${userRes.status})`);

    const userData = await userRes.json();

    // PR count is best-effort; a failure here shouldn't fail the whole route.
    let totalPrs = null;
    try {
      const prRes = await fetchWithTimeout(
        `https://api.github.com/search/issues?q=author:${username}+type:pr`,
        { headers }
      );
      if (prRes.ok) {
        const prData = await prRes.json();
        totalPrs = prData.total_count ?? null;
      } else {
        console.warn(`GitHub PR count fetch returned HTTP ${prRes.status}`);
      }
    } catch (prErr) {
      console.warn('GitHub PR count fetch failed, omitting:', prErr.message);
    }

    const result = {
      repos: typeof userData.public_repos === 'number' ? userData.public_repos : null,
      stars,
      streak: streakStr,
      prs: totalPrs,
    };

    cache = { data: result, expiresAt: Date.now() + CACHE_TTL_MS };
    res.json(result);
  } catch (err) {
    console.error('GitHub API error:', err.message);
    // Serve stale cache rather than a hard error for this non-critical widget.
    if (cache.data) return res.json(cache.data);
    res.status(500).json({ message: 'Error fetching GitHub stats' });
  }
});

export default router;
