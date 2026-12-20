import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react'
import { AnimatePresence } from 'framer-motion'
import DesktopBackground from '../features/desktop/components/DesktopBackground'
import BootScreen from '../features/desktop/components/BootScreen'
import TopBar from '../features/desktop/components/TopBar'
import DesktopIcons from '../features/desktop/components/DesktopIcons'
import HeroWindow from '../features/portfolio/components/HeroWindow'
import TerminalWindow from '../features/portfolio/components/TerminalWindow'
import SideWidgets from '../features/desktop/components/SideWidgets'
import BottomDock from '../features/desktop/components/BottomDock'
import ProjectsWindow from '../features/portfolio/components/ProjectsWindow'
import ExperienceWindow from '../features/portfolio/components/ExperienceWindow'
import SkillsWindow from '../features/portfolio/components/SkillsWindow'
import ResumeWindow from '../features/portfolio/components/ResumeWindow'
import ContactWindow from '../features/portfolio/components/ContactWindow'
import WindowFrame from '../shared/components/WindowFrame'
import NekoKat from '../features/desktop/components/NekoKat'
import LockScreen from '../features/desktop/components/LockScreen'
import MobileShell from '../features/mobile/MobileShell'
import { useWindowManager, WindowId } from '../context/WindowContext'
import { portfolioApi } from '../shared/services/api'
import { useIsMobile } from '../shared/hooks/useIsMobile'

// F3: Lazy-load StudioCMS — it's heavy and only needed when the user opens it
const StudioCMS = lazy(() => import('../features/cms/components/StudioCMS'))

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
  const [theme, setTheme] = useState<Theme>('aurora')
  const isMobile = useIsMobile()
  const visitTrackedRef = useRef(false)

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

  return (
    <>
      <BootScreen onComplete={handleBootComplete} />

      {bootDone && (
        <>
          <LockScreen idleTimeoutMs={60000} />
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
        </>
      )}

      {/* Neko cat — desktop only in Phase 0; mobile perched mode added in Phase 2 */}
      {bootDone && !isMobile && <NekoKat />}
    </>
  )
}

interface DesktopShellProps {
  activeNavSection: string
  minimizedSections: Set<string>
  onNavClick: (section: string) => void
  onDesktopIconOpen: (id: string) => void
  theme: Theme
  onThemeChange: (t: string) => void
  openWindowIds: Set<string>
  hasMaximizedWindow: boolean
}

function DesktopShell({
  activeNavSection,
  minimizedSections,
  onNavClick,
  onDesktopIconOpen,
  theme,
  onThemeChange,
  openWindowIds,
  hasMaximizedWindow,
}: DesktopShellProps) {
  const { windows, openWindow } = useWindowManager()

  return (
    <div
      className="desktop-grid desktop-reveal"
      style={{
        width: '100vw',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        color: 'var(--text-primary)',
        position: 'relative',
      }}
    >
      {/* Background — pixel wallpaper + doodles + parallax (z=0, behind everything) */}
      <DesktopBackground />

      {/* Top bar */}
      <TopBar
        activeSection={activeNavSection}
        onSectionChange={onNavClick}
        theme={theme}
        onThemeChange={onThemeChange}
        minimizedSections={minimizedSections}
      />

      {/* Main workspace */}
      <div style={{
        flex: 1,
        display: 'flex',
        gap: 0,
        overflow: 'hidden',
        minHeight: 0,
      }}>
        {/* Left: Desktop Icons */}
        <DesktopIcons onOpen={onDesktopIconOpen} />
        {/* Divider */}
        <div style={{ width: 1, background: 'var(--border-light)', opacity: 0.4, flexShrink: 0 }} />

        {/* Center: Main desktop area */}
        <div
          data-desktop-canvas
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: 10,
            overflow: 'hidden',
            minWidth: 0,
          }}
        >
          {/* Empty canvas — wallpaper, doodles and wordmark all live in DesktopBackground */}
          <div style={{ flex: 1 }} />
        </div>

        {/* Right: Widgets */}
        {/* Divider */}
        <div style={{ width: 1, background: 'var(--border-light)', opacity: 0.4, flexShrink: 0 }} />
        <SideWidgets />
      </div>

      {/* Bottom Dock — receives live open-window IDs for active dots (F4) */}
      <BottomDock
        onOpenTerminal={() => openWindow('terminal')}
        onOpenProjects={() => openWindow('projects')}
        onOpenContact={() => openWindow('contact')}
        onOpenResume={() => openWindow('resume')}
        onOpenSettings={() => openWindow('studio')}
        openWindowIds={openWindowIds}
        isHidden={hasMaximizedWindow}
      />

      {/* Draggable Windows Overlay */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10, overflow: 'hidden' }}>
        <AnimatePresence>
          {windows
            .filter(win => win.isOpen && !win.isMinimized)
            .map(win => {
              const renderContent = () => {
                switch (win.id) {
                  case 'home':
                    return (
                      <HeroWindow
                        onOpenTerminal={() => openWindow('terminal')}
                        onOpenProjects={() => openWindow('projects')}
                      />
                    )
                  case 'projects':
                    return <ProjectsWindow />
                  case 'experience':
                    return <ExperienceWindow />
                  case 'skills':
                    return <SkillsWindow />
                  case 'resume':
                    return <ResumeWindow />
                  case 'contact':
                    return <ContactWindow />
                  case 'terminal':
                    return <TerminalWindow onThemeChange={onThemeChange} />
                  case 'studio':
                    // F3: StudioCMS is lazy-loaded — show a minimal spinner while the chunk loads
                    return (
                      <Suspense fallback={
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                          Loading Studio CMS...
                        </div>
                      }>
                        <StudioCMS />
                      </Suspense>
                    )
                  default:
                    return null
                }
              }

              return (
                <WindowFrame
                  key={win.id}
                  id={win.id}
                  title={win.title}
                  zIndex={win.zIndex}
                  isOpen={win.isOpen}
                  isMinimized={win.isMinimized}
                  isMaximized={win.isMaximized}
                  x={win.x}
                  y={win.y}
                  width={win.width}
                  height={win.height}
                  spawnOrigin={win.spawnOrigin}
                >
                  <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    {renderContent()}
                  </div>
                </WindowFrame>
              )
            })}
        </AnimatePresence>
      </div>
    </div>
  )
}
