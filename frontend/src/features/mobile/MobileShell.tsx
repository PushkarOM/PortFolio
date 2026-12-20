import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DesktopBackground from '../desktop/components/DesktopBackground'
import StatusBar from './StatusBar'
import NavBar from './NavBar'
import AppScreen from './AppScreen'
import Recents from './Recents'
import NotificationShade from './NotificationShade'
import SearchSheet from './SearchSheet'
import Launcher from './Launcher/Launcher'
import type { MobileAppDef } from './apps'
import HeroWindow from '../portfolio/components/HeroWindow'
import TerminalWindow from '../portfolio/components/TerminalWindow'
import ProjectsWindow from '../portfolio/components/ProjectsWindow'
import ExperienceWindow from '../portfolio/components/ExperienceWindow'
import SkillsWindow from '../portfolio/components/SkillsWindow'
import ResumeWindow from '../portfolio/components/ResumeWindow'
import ContactWindow from '../portfolio/components/ContactWindow'
import { useWindowManager, type WindowId } from '../../context/WindowContext'

const StudioCMS = lazy(() => import('../cms/components/StudioCMS'))

type Theme = 'aurora' | 'midnight' | 'retro' | 'matrix'

interface Props {
  activeNavSection: string
  minimizedSections: Set<string>
  onNavClick: (section: string) => void
  theme: Theme
  onThemeChange: (t: string) => void
  openWindowIds: Set<string>
  hasMaximizedWindow: boolean
}

export default function MobileShell({
  theme,
  onThemeChange,
}: Props) {
  const { windows, activeWindowId, openWindow, closeWindow, goHome, closeAllWindows } = useWindowManager()
  const backHandlerRef = useRef<(() => boolean) | null>(null)
  const [shadeOpen, setShadeOpen] = useState(false)
  const [recentsOpen, setRecentsOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [showNeko, setShowNeko] = useState(true)
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(null)
  const [launcherResetSignal, setLauncherResetSignal] = useState(0)
  const [showHint, setShowHint] = useState(false)

  // First-run launcher hint (shown once via localStorage)
  useEffect(() => {
    try {
      if (localStorage.getItem('pushkaros_mobile_hint_seen') === '1') return
      localStorage.setItem('pushkaros_mobile_hint_seen', '1')
    } catch {
      return
    }
    const showTimer = setTimeout(() => setShowHint(true), 500)
    const hideTimer = setTimeout(() => setShowHint(false), 5000)
    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }
  }, [])

  // Escape key closes top overlay for keyboard accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (shadeOpen) setShadeOpen(false)
      else if (recentsOpen) setRecentsOpen(false)
      else if (searchOpen) setSearchOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shadeOpen, recentsOpen, searchOpen])

  const visibleWindows = windows.filter(win => win.isOpen && !win.isMinimized)
  const hasVisibleApp = visibleWindows.length > 0

  const registerProjectsBackHandler = useCallback((handler: (() => boolean) | null) => {
    backHandlerRef.current = handler
  }, [])

  const clearPendingProject = useCallback(() => {
    setPendingProjectId(null)
  }, [])

  const handleBack = useCallback(() => {
    if (shadeOpen) {
      setShadeOpen(false)
      return
    }
    if (recentsOpen) {
      setRecentsOpen(false)
      return
    }
    if (searchOpen) {
      setSearchOpen(false)
      return
    }
    if (backHandlerRef.current && backHandlerRef.current()) {
      return
    }
    if (activeWindowId) {
      closeWindow(activeWindowId)
    } else if (visibleWindows.length > 0) {
      const top = visibleWindows.reduce((max, w) => (w.zIndex > max.zIndex ? w : max), visibleWindows[0])
      closeWindow(top.id)
    }
  }, [shadeOpen, recentsOpen, searchOpen, activeWindowId, visibleWindows, closeWindow])

  const handleHome = useCallback(() => {
    setShadeOpen(false)
    setRecentsOpen(false)
    setSearchOpen(false)
    setLauncherResetSignal(s => s + 1)
    goHome()
  }, [goHome])

  const handleToggleRecents = useCallback(() => {
    setShadeOpen(false)
    setSearchOpen(false)
    setRecentsOpen(o => !o)
  }, [])

  const handleOpenShade = useCallback(() => {
    setSearchOpen(false)
    setShadeOpen(true)
  }, [])

  const handleOpenSearch = useCallback(() => {
    setShadeOpen(false)
    setRecentsOpen(false)
    setSearchOpen(true)
  }, [])

  const handleAppBack = useCallback(
    (id: WindowId) => {
      if (activeWindowId === id && backHandlerRef.current && backHandlerRef.current()) {
        return
      }
      closeWindow(id)
    },
    [activeWindowId, closeWindow]
  )

  const handleLaunchApp = useCallback(
    (app: MobileAppDef, _origin: { x: number; y: number }) => {
      if (app.href) {
        window.open(app.href, '_blank', 'noopener,noreferrer')
        return
      }
      if (app.windowId) {
        setShadeOpen(false)
        setRecentsOpen(false)
        setSearchOpen(false)
        openWindow(app.windowId)
      }
    },
    [openWindow]
  )

  const handleOpenProjectFromSearch = useCallback(
    (projectId: string) => {
      setPendingProjectId(projectId)
      setSearchOpen(false)
      setRecentsOpen(false)
      setShadeOpen(false)
      openWindow('projects')
    },
    [openWindow]
  )

  return (
    <div
      className="desktop-grid desktop-reveal mobile-shell"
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
      <DesktopBackground />

      <StatusBar
        onOpenShade={handleOpenShade}
        transparent={!hasVisibleApp && !searchOpen && !recentsOpen}
      />

      {/* Launcher home screen */}
      <Launcher
        showNeko={showNeko && !hasVisibleApp}
        resetSignal={launcherResetSignal}
        onLaunch={handleLaunchApp}
        onOpenSearch={handleOpenSearch}
        onOpenShade={handleOpenShade}
      />

      {/* Full-screen app container (z=20, below search/recents/shade/nav/status) */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 20 }}>
        <AnimatePresence>
          {visibleWindows.map(win => {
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
                  return (
                    <ProjectsWindow
                      initialProjectId={pendingProjectId}
                      onInitialProjectConsumed={clearPendingProject}
                      onRegisterBackHandler={registerProjectsBackHandler}
                    />
                  )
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
                  return (
                    <Suspense
                      fallback={
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                          Loading Studio CMS...
                        </div>
                      }
                    >
                      <StudioCMS />
                    </Suspense>
                  )
                default:
                  return null
              }
            }

            return (
              <AppScreen
                key={win.id}
                id={win.id}
                zIndex={win.zIndex}
                spawnOrigin={win.spawnOrigin}
                onBack={() => handleAppBack(win.id)}
                onClose={() => closeWindow(win.id)}
              >
                {renderContent()}
              </AppScreen>
            )
          })}
        </AnimatePresence>
      </div>

      {/* Search Sheet (z=40) */}
      <SearchSheet
        open={searchOpen}
        onLaunchApp={handleLaunchApp}
        onOpenProject={handleOpenProjectFromSearch}
        onClose={() => setSearchOpen(false)}
      />

      {/* Recents Overview (z=50) */}
      <Recents
        open={recentsOpen}
        windows={windows}
        onResume={id => {
          setRecentsOpen(false)
          openWindow(id)
        }}
        onDismiss={id => closeWindow(id)}
        onClearAll={() => {
          setRecentsOpen(false)
          closeAllWindows()
        }}
        onClose={() => setRecentsOpen(false)}
      />

      {/* First-run gesture hint toast */}
      <AnimatePresence>
        {showHint && !hasVisibleApp && !shadeOpen && !recentsOpen && !searchOpen && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={() => setShowHint(false)}
            style={{
              position: 'fixed',
              bottom: 'calc(140px + env(safe-area-inset-bottom))',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 30,
              padding: '8px 14px',
              borderRadius: 999,
              background: 'var(--bg-topbar)',
              color: 'var(--text-topbar)',
              border: '1px solid rgba(255,255,255,0.12)',
              fontFamily: 'var(--font-body)',
              fontSize: 12,
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              cursor: 'pointer',
            }}
          >
            Swipe down for settings, swipe left for widgets
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification Shade & Quick Settings (z=60) */}
      <NotificationShade
        open={shadeOpen}
        theme={theme}
        onThemeChange={onThemeChange}
        showNeko={showNeko}
        onToggleNeko={() => setShowNeko(s => !s)}
        onOpenContact={() => openWindow('contact')}
        onClose={() => setShadeOpen(false)}
      />

      <NavBar
        onBack={handleBack}
        onHome={handleHome}
        onRecents={handleToggleRecents}
        transparent={!hasVisibleApp && !searchOpen && !recentsOpen}
        recentsActive={recentsOpen}
      />
    </div>
  )
}
