import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { portfolioApi, NowBuildingItem, LearningItem } from '../../../shared/services/api'
import { getThemeColor } from '../../../shared/utils/colorUtils'
import { getSystemInfo, subscribeBattery, type BatteryInfo } from '../../../shared/utils/systemInfo'
import { useIsMobile } from '../../../shared/hooks/useIsMobile'

function WidgetShell({ title, children, accent = '#3B82F6', className, style }: {
  title: string
  children: React.ReactNode
  accent?: string
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <div className={`window widget-slide-in ${className || ''}`} style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0, height: '100%', ...style }}>
      <div style={{
        background: 'var(--bg-topbar)',
        padding: '5px 10px',
        display: 'flex', alignItems: 'center', gap: 6,
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <div style={{ width: 7, height: 7, borderRadius: '50%', background: accent, flexShrink: 0 }} />
        <span style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'rgba(148,163,184,0.75)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
      </div>
      <div style={{ padding: '10px 12px', background: 'var(--bg-window)', flex: 1 }}>
        {children}
      </div>
    </div>
  )
}

export function Neofetch() {
  const sysInfo = useMemo(() => getSystemInfo(), [])
  const isMobile = useIsMobile()
  const [uptime, setUptime] = useState(0)
  const [now, setNow] = useState(() => new Date())
  const [battery, setBattery] = useState<BatteryInfo | null>(null)

  useEffect(() => {
    const t = setInterval(() => {
      setUptime(u => u + 1)
      setNow(new Date())
    }, 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    return subscribeBattery(setBattery)
  }, [])

  const fmtUptime = () => {
    const h = Math.floor(uptime / 3600)
    const m = Math.floor((uptime % 3600) / 60)
    const s = uptime % 60
    return `${h}h ${m}m ${s}s`
  }

  const fmtTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const batteryText = battery ? `${battery.level}%${battery.charging ? ' ⚡' : ''}` : 'N/A'

  const rows = [
    { key: 'OS', val: sysInfo.os },
    { key: 'Browser', val: sysInfo.browser },
    { key: 'Time', val: fmtTime },
    { key: 'Battery', val: batteryText },
    { key: 'Display', val: sysInfo.display },
    { key: 'Uptime', val: fmtUptime() },
    { key: 'CPU', val: sysInfo.cpuCores },
    { key: 'Memory', val: sysInfo.memory },
  ]

  return (
    <WidgetShell title="system_info.sys" accent="var(--mint)" style={{ animationDelay: '0ms', gridColumn: '1 / -1' }}>
      <div style={{ display: 'flex', flexWrap: isMobile ? 'wrap' : 'nowrap', gap: isMobile ? 10 : 12, alignItems: 'center' }}>
        {/* ASCII art mini */}
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: isMobile ? 9 : 8.5,
            color: 'var(--blue-sky)',
            lineHeight: 1.3,
            flexShrink: 0,
            whiteSpace: 'pre',
          }}
        >
{`  /\\_/\\\\
 ( o.o )
  > ^ <`}
        </div>
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: isMobile ? 'repeat(auto-fit, minmax(122px, 1fr))' : '1fr 1fr',
            columnGap: 10,
            rowGap: isMobile ? 4 : 2,
            minWidth: isMobile ? 180 : 0,
          }}
        >
          {rows.map(r => (
            <div key={r.key} title={`${r.key}: ${r.val}`} style={{ display: 'flex', gap: 4, minWidth: 0 }}>
              <span style={{ fontSize: isMobile ? 10.5 : 9.5, fontFamily: 'var(--font-mono)', color: 'var(--blue-sky)', flexShrink: 0 }}>{r.key}:</span>
              <span style={{ fontSize: isMobile ? 10.5 : 9.5, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.val}</span>
            </div>
          ))}
        </div>
      </div>
      {/* Color swatches */}
      <div style={{ display: 'flex', gap: 3, marginTop: 8 }}>
        {['var(--bg-topbar)', 'var(--blue-deep)', 'var(--blue-primary)', 'var(--blue-bright)', 'var(--blue-sky)', 'var(--purple)', 'var(--border-window)', 'var(--bg-window)'].map(c => (
          <div key={c} style={{ width: 10, height: 10, borderRadius: 2, background: c }} />
        ))}
      </div>
    </WidgetShell>
  )
}

export function NowBuilding() {
  const [items, setItems] = useState<NowBuildingItem[]>([])

  const loadData = async () => {
    try {
      const data = await portfolioApi.getNowBuilding()
      setItems(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
    window.addEventListener('pushkaros-data-change', loadData)
    return () => window.removeEventListener('pushkaros-data-change', loadData)
  }, [])

  if (items.length === 0) return null

  return (
    <WidgetShell title="now_building.md" accent="var(--blue-bright)" style={{ animationDelay: '80ms' }}>
      {items.map((item, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
          <div style={{ width: 5, height: 5, borderRadius: '50%', background: getThemeColor(item.dot), flexShrink: 0 }} />
          <span style={{ fontSize: 11, fontFamily: 'var(--font-body)', color: 'var(--text-secondary)' }}>{item.text}</span>
        </div>
      ))}
    </WidgetShell>
  )
}
function CountUpNumber({ value, duration = 1000 }: { value: string | number; duration?: number }) {
  const [displayVal, setDisplayVal] = useState<string>('0')
  const hasAnimated = useRef(false)

  useEffect(() => {
    if (hasAnimated.current) return
    hasAnimated.current = true

    const str = value.toString()
    if (str === '-') {
      setDisplayVal('-')
      return
    }

    const match = str.match(/^(\d+)(.*)$/)
    if (!match) {
      setDisplayVal(str)
      return
    }

    const targetNum = parseInt(match[1], 10)
    const suffix = match[2] || ''
    const startTime = performance.now()

    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const ease = 1 - Math.pow(1 - progress, 3) // easeOutCubic
      const current = Math.floor(ease * targetNum)
      setDisplayVal(`${current}${suffix}`)

      if (progress < 1) {
        requestAnimationFrame(step)
      } else {
        setDisplayVal(`${targetNum}${suffix}`)
      }
    }

    requestAnimationFrame(step)
  }, [value, duration])

  return <>{displayVal}</>
}

function LearningProgressBar({ pct, color }: { pct: number; color: string }) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setWidth(pct), 60)
    return () => clearTimeout(t)
  }, [pct])

  return (
    <div style={{ height: 3, background: 'var(--border-light)', borderRadius: 2, overflow: 'hidden' }}>
      <div style={{ width: `${width}%`, height: '100%', background: color, borderRadius: 2, transition: 'width 0.85s cubic-bezier(0.16, 1, 0.3, 1)' }} />
    </div>
  )
}

export function GitHubStats() {
  const isMobile = useIsMobile()
  const [stats, setStats] = useState<{ repos: number | null; stars: number | null; streak: string | null; prs: number | null }>({
    repos: null, stars: null, streak: null, prs: null
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const mountedRef = useRef(true)

  const fetchStats = useCallback(() => {
    setLoading(true)
    setError(false)
    portfolioApi.getGithubStats()
      .then(data => {
        if (!mountedRef.current) return
        setStats(data)
        const allMissing = data.repos === null && data.stars === null && data.streak === null && data.prs === null
        setError(allMissing)
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        if (!mountedRef.current) return
        setStats({ repos: null, stars: null, streak: null, prs: null })
        setError(true)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    mountedRef.current = true
    fetchStats()
    return () => { mountedRef.current = false }
  }, [fetchStats])

  const unavailable = !loading && (error || (stats.repos === null && stats.stars === null && stats.streak === null && stats.prs === null))

  const displayStats = [
    { label: 'Repos', value: stats.repos !== null ? stats.repos.toString() : 'n/a', color: stats.repos !== null ? 'var(--blue-primary)' : 'var(--text-muted)' },
    { label: 'Stars', value: stats.stars !== null ? stats.stars.toString() : 'n/a', color: stats.stars !== null ? 'var(--amber)' : 'var(--text-muted)' },
    { label: 'Streak', value: stats.streak !== null ? stats.streak : 'n/a', color: stats.streak !== null ? 'var(--mint)' : 'var(--text-muted)' },
    { label: 'PRs', value: stats.prs !== null ? stats.prs.toString() : 'n/a', color: stats.prs !== null ? 'var(--purple)' : 'var(--text-muted)' },
  ]
  return (
    <WidgetShell title="github_stats.json" accent="var(--amber)" style={{ animationDelay: '160ms' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        {displayStats.map(s => (
          <div key={s.label} style={{
            background: 'var(--bg-window-alt)',
            border: '1px solid var(--border-light)',
            borderRadius: 6, padding: '6px 8px',
          }}>
            <div style={{ fontSize: 15, fontFamily: 'var(--font-display)', fontWeight: 700, color: loading ? 'var(--text-muted)' : s.color, lineHeight: 1, minHeight: 15, display: 'flex', alignItems: 'center', transition: 'color 0.4s' }}>
              {loading
                ? <span className="skeleton-shimmer" style={{ display: 'inline-block', width: '60%', height: 12, borderRadius: 3 }} />
                : s.value === 'n/a'
                  ? <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 500, color: 'var(--text-muted)' }}>n/a</span>
                  : <CountUpNumber key={`${s.label}-${s.value}`} value={s.value} />}
            </div>
            <div style={{ fontSize: 9.5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 3 }}>{s.label}</div>
          </div>
        ))}
      </div>
      {unavailable && (
        <div style={{
          marginTop: 8,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          fontSize: 9.5,
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
        }}>
          <span>GitHub stats unavailable</span>
          <button
            type="button"
            onClick={fetchStats}
            style={{
              background: 'var(--bg-window-alt)',
              border: '1px solid var(--border-light)',
              borderRadius: isMobile ? 6 : 4,
              padding: isMobile ? '6px 12px' : '2px 7px',
              minHeight: isMobile ? 34 : undefined,
              fontSize: isMobile ? 11 : 9.5,
              fontFamily: 'var(--font-mono)',
              color: 'var(--blue-primary)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            Retry
          </button>
        </div>
      )}
    </WidgetShell>
  )
}

export function CurrentlyLearning() {
  const [items, setItems] = useState<LearningItem[]>([])

  const loadData = async () => {
    try {
      const data = await portfolioApi.getLearningLog()
      setItems(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
    window.addEventListener('pushkaros-data-change', loadData)
    return () => window.removeEventListener('pushkaros-data-change', loadData)
  }, [])

  if (items.length === 0) return null
  return (
    <WidgetShell title="learning.log" accent="var(--purple)" style={{ animationDelay: '240ms' }}>
      {items.map(item => (
        <div key={item.name} style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{item.name}</span>
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{item.pct}%</span>
          </div>
          <LearningProgressBar pct={item.pct} color={getThemeColor(item.color)} />
        </div>
      ))}
    </WidgetShell>
  )
}

const CHAI_RECEIPTS = [
  'Keep your ₹, star a repo instead.',
  'Chai is on the house. Virtual cup served.',
  'I accept pull requests as tips.',
  'No UPI needed, just say hi in Contact.',
  'Error 402: Payment rejected. Chai is free.',
  '100% adrak, 0% invoice.',
]

export function ChaiCounter() {
  const isMobile = useIsMobile()
  const [count, setCount] = useState(0)
  const [receipt, setReceipt] = useState<string | null>(null)
  const [receiptIdx, setReceiptIdx] = useState(0)
  const [poured, setPoured] = useState(false)
  // mounted ref guards against setState on unmounted component (Issue 13)
  const mountedRef = useRef(true)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const loadChaiCount = async () => {
    try {
      const val = await portfolioApi.getChaiCount()
      if (mountedRef.current) setCount(val)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    mountedRef.current = true
    loadChaiCount()

    window.addEventListener('pushkaros-data-change', loadChaiCount)
    return () => {
      mountedRef.current = false
      window.removeEventListener('pushkaros-data-change', loadChaiCount)
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    }
  }, [])

  const handleBuyChai = () => {
    const message = CHAI_RECEIPTS[receiptIdx % CHAI_RECEIPTS.length]
    setReceipt(message)
    setReceiptIdx(i => i + 1)
    setPoured(true)
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    resetTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setPoured(false)
    }, 1800)
  }

  return (
    <WidgetShell title="cutting_chai.sh" accent="#D97706" style={{ animationDelay: '320ms' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, height: '100%', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 }}>
          <div style={{ fontSize: 22, fontFamily: 'var(--font-display)', fontWeight: 700, color: '#D97706', lineHeight: 1 }}>
            {count} ☕
          </div>
          <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textAlign: 'right' }}>visitors today</div>
        </div>
        <button
          onClick={handleBuyChai}
          style={{
            width: '100%',
            minHeight: isMobile ? 40 : undefined,
            background: poured ? 'rgba(217, 119, 6, 0.28)' : 'rgba(217, 119, 6, 0.15)',
            border: '1px solid rgba(217, 119, 6, 0.3)',
            borderRadius: isMobile ? 8 : 6,
            padding: isMobile ? '8px 10px' : '5px 8px',
            color: '#D97706',
            fontSize: isMobile ? 11.5 : 10,
            fontFamily: 'var(--font-mono)', cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'background 0.2s ease',
          }}
        >{poured ? 'poured! ✓' : 'buy me chai'}</button>
        {receipt && (
          <div style={{
            padding: '5px 7px',
            borderRadius: 6,
            background: 'rgba(217, 119, 6, 0.08)',
            border: '1px dashed rgba(217, 119, 6, 0.25)',
            fontSize: 9.5,
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-secondary)',
            lineHeight: 1.35,
          }}>
            {receipt}
          </div>
        )}
      </div>
    </WidgetShell>
  )
}

export default function SideWidgets() {
  return (
    <div style={{
      width: 'clamp(340px, 31vw, 440px)',
      maxWidth: '100%',
      flexShrink: 0,
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 10,
      alignContent: 'start',
      overflowY: 'auto',
      padding: '12px',
    }}>
      <Neofetch />
      <NowBuilding />
      <GitHubStats />
      <CurrentlyLearning />
      <ChaiCounter />
    </div>
  )
}
