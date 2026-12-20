import { Suspense, lazy } from 'react'
import { AnimatePresence } from 'framer-motion'
import DesktopBackground from '../desktop/components/DesktopBackground'
import TopBar from '../desktop/components/TopBar'
import BottomDock from '../desktop/components/BottomDock'
import HeroWindow from '../portfolio/components/HeroWindow'
import TerminalWindow from '../portfolio/components/TerminalWindow'
import ProjectsWindow from '../portfolio/components/ProjectsWindow'
import ExperienceWindow from '../portfolio/components/ExperienceWindow'
import SkillsWindow from '../portfolio/components/SkillsWindow'
import ResumeWindow from '../portfolio/components/ResumeWindow'
import ContactWindow from '../portfolio/components/ContactWindow'
import WindowFrame from '../../shared/components/WindowFrame'
import { useWindowManager } from '../../context/WindowContext'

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

// Phase 0 placeholder: keeps current mobile appearance verbatim while moving
// mobile rendering into its own shell component. Replaced in Phases 1-3.
export default function MobileShell({
  activeNavSection,
  minimizedSections,
  onNavClick,
  theme,
  onThemeChange,
  openWindowIds,
  hasMaximizedWindow,
}: Props) {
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
      <DesktopBackground />

      <TopBar
        activeSection={activeNavSection}
        onSectionChange={onNavClick}
        theme={theme}
        onThemeChange={onThemeChange}
        minimizedSections={minimizedSections}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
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
          <div style={{ flex: 1 }} />
        </div>
      </div>

      <BottomDock
        onOpenTerminal={() => openWindow('terminal')}
        onOpenProjects={() => openWindow('projects')}
        onOpenContact={() => openWindow('contact')}
        onOpenResume={() => openWindow('resume')}
        onOpenSettings={() => openWindow('studio')}
        openWindowIds={openWindowIds}
        isHidden={hasMaximizedWindow}
      />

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
