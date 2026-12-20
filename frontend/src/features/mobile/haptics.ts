// Haptics utility for PushkarOS Mobile.
// Respects navigator.vibrate support, user Haptics toggle, and prefers-reduced-motion.

const STORAGE_KEY = 'pushkaros_haptics_enabled'

export function isHapticsEnabled(): boolean {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    return val === null ? true : val === '1'
  } catch {
    return true
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0')
  } catch {
    /* ignore storage errors */
  }
}

function canVibrate(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  if (typeof navigator.vibrate !== 'function') return false
  if (!isHapticsEnabled()) return false
  if (document.documentElement.getAttribute('data-reduce-motion') === 'true') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  return true
}

export const haptics = {
  tick: () => {
    if (canVibrate()) {
      try { navigator.vibrate(10) } catch { /* ignore */ }
    }
  },
  confirm: () => {
    if (canVibrate()) {
      try { navigator.vibrate(20) } catch { /* ignore */ }
    }
  },
}
