import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react'
import BootScreen from '../features/desktop/components/BootScreen'
import LockScreen from '../features/desktop/components/LockScreen'
import { useWindowManager, WindowId } from '../context/WindowContext'
import { portfolioApi } from '../shared/services/api'
import { useIsMobile } from '../shared/hooks/useIsMobile'

const loadDesktopShell = () => import('../features/desktop/DesktopShell')
const loadMobileShell = () => import('../features/mobile/MobileShell')

const DesktopShell = lazy(loadDesktopShell)
const MobileShell = lazy(loadMobileShell)

type Theme = 'aurora' | 'midnight' | 'retro' | 'matrix'

// F2: Lightweight in-app toast to replace browser alert()
function showToast(message: string) {
  const el = document.createElement('div')
  el.textContent = message
  Object.assign(el.style, {
    position: 'fixed',
    bottom: '90px',
    left: '50%',
    transform: 'translateX(-50%)',
    background: 'rgba(30,35,51,0.95)',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#e2e8f0',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    padding: '8px 18px',
    borderRadius: '8px',
    zIndex: '99999',
    boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
    pointerEvents: 'none',
    transition: 'opacity 0.3s',
  })
  document.body.appendChild(el)
  setTimeout(() => { el.style.opacity = '0' }, 1700)
  setTimeout(() => document.body.removeChild(el), 2000)
}

export default function App() {
  const [bootDone, setBootDone] = useState(false)
  const [shellReady, setShellReady] = useState(false)
  const [theme, setTheme] = useState<Theme>('aurora')
  const isMobile = useIsMobile()
  const visitTrackedRef = useRef(false)

  // Preload only the shell matching the current device while BootScreen runs
  useEffect(() => {
    let active = true
    const loader = isMobile ? loadMobileShell : loadDesktopShell
    loader()
      .then(() => { if (active) setShellReady(true) })
      .catch(() => { if (active) setShellReady(true) })
    return () => { active = false }
  }, [isMobile])

  // Track daily visitor once per UTC day across both desktop and mobile
  useEffect(() => {
    if (visitTrackedRef.current) return
    visitTrackedRef.current = true

    const today = new Date().toISOString().slice(0, 10)
    const lastVisit = localStorage.getItem('pushkaros_last_visit')
    if (lastVisit === today) return

    portfolioApi.recordChaiVisit()
      .then(({ synced }) => {
        if (synced) {
          localStorage.setItem('pushkaros_last_visit', today)
        }
      })
      .catch(err => console.error('Failed to record daily visit:', err))
  }, [])

  const {
    windows,
    activeWindowId,
    openWindow,
  } = useWindowManager()

  // Apply theme to document and sync mobile browser theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme === 'aurora' ? '' : theme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-topbar').trim()
      if (bg) meta.setAttribute('content', bg)
    }
  }, [theme])

  // E8: stable callback reference — prevents BootScreen from re-rendering every render cycle
  const handleBootComplete = useCallback(() => setBootDone(true), [])

  const handleThemeChange = useCallback((t: string) => {
    if (['aurora', 'midnight', 'retro', 'matrix'].includes(t)) {
      setTheme(t as Theme)
    }
  }, [])

  // Stable derived value (empty when no window is focused)
  const activeNavSection = useMemo(() => {
    if (!activeWindowId) return ''
    switch (activeWindowId) {
      case 'home': return 'Home'
      case 'projects': return 'Projects'
      case 'experience': return 'Experience'
      case 'skills': return 'Skills'
      case 'resume': return 'Resume'
      case 'contact': return 'Contact'
      default: return ''
    }
  }, [activeWindowId])

  const minimizedSections = useMemo(() => {
    const idToSection: Partial<Record<WindowId, string>> = {
      home: 'Home',
      projects: 'Projects',
      experience: 'Experience',
      skills: 'Skills',
      resume: 'Resume',
      contact: 'Contact',
    }
    const set = new Set<string>()
    for (const w of windows) {
      if (w.isOpen && w.isMinimized) {
        const section = idToSection[w.id]
        if (section) set.add(section)
      }
    }
    return set
  }, [windows])

  const handleNavClick = useCallback((section: string) => {
    const sectionToWindowId: Record<string, WindowId> = {
      'Home': 'home',
      'Projects': 'projects',
      'Experience': 'experience',
      'Skills': 'skills',
      'Resume': 'resume',
      'Contact': 'contact',
    }
    const winId = sectionToWindowId[section]
    if (winId) openWindow(winId)
  }, [openWindow])

  // F4: Memoized Set — stable reference so BottomDock doesn't re-render on unrelated context updates
  const openWindowIds = useMemo(
    () => new Set(windows.filter(w => w.isOpen && !w.isMinimized).map(w => w.id)),
    [windows]
  )

  const hasMaximizedWindow = useMemo(
    () => windows.some(w => w.isOpen && !w.isMinimized && w.isMaximized),
    [windows]
  )

  // Stable callback for DesktopIcons — avoids recreating on every App render
  const handleDesktopIconOpen = useCallback((id: string) => {
    const mappedId = id.toLowerCase()
    if (mappedId === 'trash') {
      showToast('🗑️ Trash is empty!')
    } else {
      openWindow(mappedId as WindowId)
    }
  }, [openWindow])

  const ready = bootDone && shellReady

  return (
    <>
      {!ready && <BootScreen onComplete={handleBootComplete} />}

      {ready && (
        <>
          <LockScreen idleTimeoutMs={60000} />
          <Suspense fallback={<div style={{ position: 'fixed', inset: 0, background: '#0B1220' }} />}>
            {isMobile ? (
              <MobileShell
                activeNavSection={activeNavSection}
                minimizedSections={minimizedSections}
                onNavClick={handleNavClick}
                theme={theme}
                onThemeChange={handleThemeChange}
                openWindowIds={openWindowIds}
                hasMaximizedWindow={hasMaximizedWindow}
              />
            ) : (
              <DesktopShell
                activeNavSection={activeNavSection}
                minimizedSections={minimizedSections}
                onNavClick={handleNavClick}
                onDesktopIconOpen={handleDesktopIconOpen}
                theme={theme}
                onThemeChange={handleThemeChange}
                openWindowIds={openWindowIds}
                hasMaximizedWindow={hasMaximizedWindow}
              />
            )}
          </Suspense>
        </>
      )}
    </>
  )
}
