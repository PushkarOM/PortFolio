import { useState, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence, useIsPresent } from 'framer-motion'
import { ArrowLeft, X } from 'lucide-react'
import { MOBILE_APPS, type MobileAppDef } from './apps'
import { portfolioApi, type Project } from '../../shared/services/api'
import { haptics } from './haptics'
import { soundService } from '../../shared/services/soundService'

interface Props {
  open: boolean
  onLaunchApp: (app: MobileAppDef, origin: { x: number; y: number }) => void
  onOpenProject: (projectId: string) => void
  onClose: () => void
}

export default function SearchSheet({
  open,
  onLaunchApp,
  onOpenProject,
  onClose,
}: Props) {
  const [query, setQuery] = useState('')
  const [projects, setProjects] = useState<Project[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null
      setQuery('')
      portfolioApi.getProjects().then(setProjects).catch(() => {})
      const t = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(t)
    } else if (prevFocusRef.current) {
      prevFocusRef.current.focus?.()
      prevFocusRef.current = null
    }
  }, [open])

  const q = query.trim().toLowerCase()

  const matchedApps = useMemo(() => {
    if (!q) return MOBILE_APPS
    return MOBILE_APPS.filter(a => a.label.toLowerCase().includes(q) || a.id.includes(q))
  }, [q])

  const matchedProjects = useMemo(() => {
    if (!q) return projects.slice(0, 4)
    return projects.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.stack.some(s => s.toLowerCase().includes(q))
    )
  }, [q, projects])

  const reduced =
    typeof window !== 'undefined' &&
    (document.documentElement.getAttribute('data-reduce-motion') === 'true' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

  return (
    <AnimatePresence>
      {open && (
        <SearchSheetBody
          key="search-sheet-body"
          inputRef={inputRef}
          query={query}
          setQuery={setQuery}
          matchedApps={matchedApps}
          matchedProjects={matchedProjects}
          reduced={reduced}
          onLaunchApp={onLaunchApp}
          onOpenProject={onOpenProject}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}

interface SearchSheetBodyProps {
  inputRef: React.RefObject<HTMLInputElement | null>
  query: string
  setQuery: (q: string) => void
  matchedApps: MobileAppDef[]
  matchedProjects: Project[]
  reduced: boolean
  onLaunchApp: (app: MobileAppDef, origin: { x: number; y: number }) => void
  onOpenProject: (projectId: string) => void
  onClose: () => void
}

function SearchSheetBody({
  inputRef,
  query,
  setQuery,
  matchedApps,
  matchedProjects,
  reduced,
  onLaunchApp,
  onOpenProject,
  onClose,
}: SearchSheetBodyProps) {
  const isPresent = useIsPresent()

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Search PushkarOS"
      aria-hidden={!isPresent}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduced ? 0.08 : 0.16, ease: 'easeIn' } }}
      transition={{ duration: reduced ? 0.1 : 0.18 }}
      style={{
        position: 'fixed',
        top: 'calc(28px + env(safe-area-inset-top))',
        bottom: 'calc(48px + env(safe-area-inset-bottom))',
        left: 0,
        right: 0,
        zIndex: 40,
        background: 'var(--bg-window)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        pointerEvents: isPresent ? 'auto' : 'none',
      }}
    >
          {/* Search Input Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 10px',
              borderBottom: '1px solid var(--border-light)',
              background: 'var(--bg-window-alt)',
            }}
          >
            <button
              type="button"
              aria-label="Close search"
              onClick={() => {
                haptics.tick()
                onClose()
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <ArrowLeft size={20} />
            </button>
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search apps and projects"
              enterKeyHint="search"
              style={{
                flex: 1,
                minHeight: 40,
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-body)',
                fontSize: 15,
                outline: 'none',
              }}
            />
            {query.length > 0 && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  haptics.tick()
                  setQuery('')
                  inputRef.current?.focus()
                }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={19} />
              </button>
            )}
          </div>

          {/* Results */}
          <div
            className="mobile-scroll"
            style={{
              flex: 1,
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {matchedApps.length === 0 && matchedProjects.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '36px 16px',
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  color: 'var(--text-muted)',
                }}
              >
                No match. Try &apos;projects&apos; or &apos;resume&apos;.
              </div>
            ) : (
              <>
                {matchedApps.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--text-muted)',
                        marginBottom: 8,
                      }}
                    >
                      Apps
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {matchedApps.map(app => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={e => {
                            soundService.playClick()
                            haptics.tick()
                            const rect = e.currentTarget.getBoundingClientRect()
                            onClose()
                            onLaunchApp(app, {
                              x: Math.round(rect.left + 28),
                              y: Math.round(rect.top + rect.height / 2),
                            })
                          }}
                          style={{
                            width: '100%',
                            minHeight: 52,
                            padding: '8px 10px',
                            borderRadius: 12,
                            border: 'none',
                            background: 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            textAlign: 'left',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          <div
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 11,
                              background: app.bg,
                              color: app.color,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {app.icon}
                          </div>
                          <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 500 }}>
                            {app.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {matchedProjects.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--text-muted)',
                        marginBottom: 8,
                      }}
                    >
                      Projects
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {matchedProjects.map(project => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => {
                            soundService.playClick()
                            haptics.tick()
                            onClose()
                            onOpenProject(project.id)
                          }}
                          style={{
                            width: '100%',
                            minHeight: 56,
                            padding: '10px 12px',
                            borderRadius: 12,
                            border: '1px solid var(--border-light)',
                            background: 'var(--bg-window-alt)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            textAlign: 'left',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          <span style={{ fontSize: 20, flexShrink: 0 }}>{project.emoji}</span>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600 }}>
                              {project.name}
                            </div>
                            <div
                              style={{
                                fontFamily: 'var(--font-body)',
                                fontSize: 12,
                                color: 'var(--text-secondary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {project.description}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
    </motion.div>
  )
}
