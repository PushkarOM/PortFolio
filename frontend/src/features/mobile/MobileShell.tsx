import { Suspense, lazy, useCallback, useRef } from 'react'
import { AnimatePresence } from 'framer-motion'
import DesktopBackground from '../desktop/components/DesktopBackground'
import StatusBar from './StatusBar'
import NavBar from './NavBar'
import AppScreen from './AppScreen'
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
  onThemeChange,
}: Props) {
  const { windows, activeWindowId, openWindow, closeWindow, goHome } = useWindowManager()
  const backHandlerRef = useRef<(() => boolean) | null>(null)

  const visibleWindows = windows.filter(win => win.isOpen && !win.isMinimized)
  const hasVisibleApp = visibleWindows.length > 0

  const handleBack = useCallback(() => {
    if (backHandlerRef.current && backHandlerRef.current()) {
      return
    }
    if (activeWindowId) {
      closeWindow(activeWindowId)
    } else if (visibleWindows.length > 0) {
      const top = visibleWindows.reduce((max, w) => (w.zIndex > max.zIndex ? w : max), visibleWindows[0])
      closeWindow(top.id)
    }
  }, [activeWindowId, visibleWindows, closeWindow])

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
        openWindow(app.windowId)
      }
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
        onOpenShade={() => {}}
        transparent={!hasVisibleApp}
      />

      {/* Launcher home screen */}
      <Launcher
        showNeko={!hasVisibleApp}
        onLaunch={handleLaunchApp}
        onOpenSearch={() => {}}
        onOpenShade={() => {}}
      />

      {/* Full-screen app container */}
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

      <NavBar
        onBack={handleBack}
        onHome={goHome}
        onRecents={() => {}}
        transparent={!hasVisibleApp}
      />
    </div>
  )
}
