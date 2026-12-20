import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useIsPresent } from 'framer-motion'
import { X } from 'lucide-react'
import type { WindowInstance, WindowId } from '../../context/WindowContext'
import { getAppByWindowId, MOBILE_APP_TITLES } from './apps'
import { portfolioApi } from '../../shared/services/api'
import { haptics } from './haptics'
import { soundService } from '../../shared/services/soundService'

const RECENTS_HINT_KEY = 'pushkaros_recents_hint_dismissed'

interface Props {
  open: boolean
  windows: WindowInstance[]
  onResume: (id: WindowId) => void
  onDismiss: (id: WindowId) => void
  onClearAll: () => void
  onClose: () => void
}

export default function Recents({
  open,
  windows,
  onResume,
  onDismiss,
  onClearAll,
  onClose,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)
  const cardDraggedRef = useRef(false)
  const [projectCount, setProjectCount] = useState<number | null>(null)
  const [lastCmd, setLastCmd] = useState<string | null>(null)
  const [showSwipeHint, setShowSwipeHint] = useState(() => {
    try {
      return localStorage.getItem(RECENTS_HINT_KEY) !== '1'
    } catch {
      return true
    }
  })

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null
      containerRef.current?.focus()
      portfolioApi.getProjects().then(p => setProjectCount(p.length)).catch(() => {})
      try {
        setLastCmd(localStorage.getItem('pushkaros_last_terminal_cmd'))
      } catch {
        setLastCmd(null)
      }
    } else if (prevFocusRef.current) {
      prevFocusRef.current.focus?.()
      prevFocusRef.current = null
    }
  }, [open])

  const markHintUsed = () => {
    if (!showSwipeHint) return
    setShowSwipeHint(false)
    try { localStorage.setItem(RECENTS_HINT_KEY, '1') } catch { /* ignore */ }
  }

  const getPreviewLine = (id: WindowId): string => {
    switch (id) {
      case 'home':
        return 'AI & Software Engineer'
      case 'projects':
        return projectCount !== null ? `${projectCount} projects` : 'Featured work'
      case 'experience':
        return 'Work history & timeline'
      case 'skills':
        return 'Tech stack & proficiency'
      case 'resume':
        return 'PDF resume'
      case 'contact':
        return 'Say hello'
      case 'terminal':
        return lastCmd ? `> ${lastCmd}` : 'Interactive shell'
      case 'studio':
        return 'Admin content editor'
      default:
        return ''
    }
  }

  const recentApps = windows
    .filter(w => w.isOpen)
    .sort((a, b) => b.zIndex - a.zIndex)

  const reduced =
    typeof window !== 'undefined' &&
    (document.documentElement.getAttribute('data-reduce-motion') === 'true' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

  return (
    <AnimatePresence>
      {open && (
        <RecentsOverlay
          key="recents-overlay"
          containerRef={containerRef}
          recentApps={recentApps}
          reduced={reduced}
          cardDraggedRef={cardDraggedRef}
          showSwipeHint={showSwipeHint}
          getPreviewLine={getPreviewLine}
          onResume={onResume}
          onDismiss={id => {
            markHintUsed()
            onDismiss(id)
          }}
          onClearAll={() => {
            markHintUsed()
            onClearAll()
          }}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}

interface RecentsOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  recentApps: WindowInstance[]
  reduced: boolean
  cardDraggedRef: React.MutableRefObject<boolean>
  showSwipeHint: boolean
  getPreviewLine: (id: WindowId) => string
  onResume: (id: WindowId) => void
  onDismiss: (id: WindowId) => void
  onClearAll: () => void
  onClose: () => void
}

function RecentsOverlay({
  containerRef,
  recentApps,
  reduced,
  cardDraggedRef,
  showSwipeHint,
  getPreviewLine,
  onResume,
  onDismiss,
  onClearAll,
  onClose,
}: RecentsOverlayProps) {
  const isPresent = useIsPresent()

  return (
    <motion.div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Recent apps"
      aria-hidden={!isPresent}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduced ? 0.08 : 0.16, ease: 'easeIn' } }}
      transition={{ duration: reduced ? 0.12 : 0.18 }}
      onClick={() => { if (isPresent) onClose() }}
      style={{
        position: 'fixed',
        top: 'calc(28px + env(safe-area-inset-top))',
        bottom: 'calc(48px + env(safe-area-inset-bottom))',
        left: 0,
        right: 0,
        zIndex: 50,
        background: 'rgba(6, 13, 24, 0.72)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '20px 0',
        outline: 'none',
        pointerEvents: isPresent ? 'auto' : 'none',
      }}
    >
      {recentApps.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            fontFamily: 'var(--font-body)',
            fontSize: 14,
            color: 'var(--text-topbar)',
            opacity: 0.75,
          }}
        >
          No recent apps
        </div>
      ) : (
        <>
          <div
            className="mobile-h-scroll"
            onClick={e => e.stopPropagation()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '24px 24px',
              scrollSnapType: 'x mandatory',
            }}
          >
            <AnimatePresence>
              {recentApps.map(win => {
                const app = getAppByWindowId(win.id)
                const title = MOBILE_APP_TITLES[win.id] || win.id
                const bg = app?.bg || 'var(--blue-primary)'

                return (
                  <motion.div
                    key={win.id}
                    layout
                    drag={isPresent ? 'y' : false}
                    dragDirectionLock
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={{ top: 1, bottom: 0.1 }}
                    onDragStart={() => {
                      cardDraggedRef.current = true
                    }}
                    onDragEnd={(_, info) => {
                      if (isPresent && (info.offset.y < -55 || info.velocity.y < -280)) {
                        soundService.playWindowClose()
                        haptics.confirm()
                        onDismiss(win.id)
                      }
                      window.setTimeout(() => {
                        cardDraggedRef.current = false
                      }, 80)
                    }}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -220, scale: 0.85, transition: { duration: 0.18, ease: 'easeIn' } }}
                    transition={{ duration: reduced ? 0.12 : 0.22 }}
                    onClick={() => {
                      if (!isPresent || cardDraggedRef.current) return
                      soundService.playClick()
                      haptics.tick()
                      onResume(win.id)
                    }}
                    style={{
                      flex: '0 0 72%',
                      maxWidth: 270,
                      height: 'min(52dvh, 380px)',
                      scrollSnapAlign: 'center',
                      borderRadius: 20,
                      background: 'var(--bg-window)',
                      border: '1px solid var(--border-window)',
                      boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      position: 'relative',
                      touchAction: 'pan-x',
                    }}
                  >
                    {/* Card Header */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 12px',
                        background: 'var(--bg-topbar)',
                        color: 'var(--text-topbar)',
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          background: bg,
                          color: app?.color || '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transform: 'scale(0.85)',
                          flexShrink: 0,
                        }}
                      >
                        {app?.icon}
                      </div>
                      <span
                        style={{
                          flex: 1,
                          fontFamily: 'var(--font-display)',
                          fontSize: 13.5,
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {title}
                      </span>
                      <button
                        type="button"
                        disabled={!isPresent}
                        aria-label={`Close ${title}`}
                        onClick={e => {
                          e.stopPropagation()
                          haptics.tick()
                          onDismiss(win.id)
                        }}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          border: 'none',
                          background: 'rgba(255,255,255,0.08)',
                          color: 'var(--text-topbar)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {/* Card Preview */}
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        background: 'var(--bg-window-alt)',
                        padding: 20,
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          background: bg,
                          color: app?.color || '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
                        }}
                      >
                        {app?.icon}
                      </div>
                      <div
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: 15,
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {title}
                      </div>
                      <div
                        style={{
                          fontFamily: win.id === 'terminal' ? 'var(--font-mono)' : 'var(--font-body)',
                          fontSize: 12.5,
                          color: 'var(--text-secondary)',
                          maxWidth: '100%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {getPreviewLine(win.id)}
                      </div>
                      {showSwipeHint && (
                        <div
                          style={{
                            marginTop: 6,
                            fontFamily: 'var(--font-mono)',
                            fontSize: 10.5,
                            color: 'var(--text-muted)',
                          }}
                        >
                          Swipe up to close
                        </div>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
            <button
              type="button"
              disabled={!isPresent}
              onClick={e => {
                e.stopPropagation()
                haptics.confirm()
                onClearAll()
              }}
              style={{
                minHeight: 44,
                padding: '0 22px',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'rgba(255,255,255,0.1)',
                color: '#fff',
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Clear all
            </button>
          </div>
        </>
      )}
    </motion.div>
  )
}
