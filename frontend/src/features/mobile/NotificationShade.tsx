import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useIsPresent } from 'framer-motion'
import {
  Palette,
  Volume2,
  VolumeX,
  Cat,
  Vibrate,
  Accessibility,
  Lock,
  MessageSquare,
} from 'lucide-react'
import { soundService } from '../../shared/services/soundService'
import { portfolioApi, type NowBuildingItem } from '../../shared/services/api'
import { haptics, isHapticsEnabled, setHapticsEnabled } from './haptics'

type Theme = 'aurora' | 'midnight' | 'retro' | 'matrix'
const THEME_ORDER: Theme[] = ['aurora', 'midnight', 'retro', 'matrix']
const THEME_LABELS: Record<Theme, string> = {
  aurora: 'Aurora',
  midnight: 'Midnight',
  retro: 'RetroOS',
  matrix: 'Matrix',
}

interface Props {
  open: boolean
  theme: Theme
  onThemeChange: (t: string) => void
  showNeko: boolean
  onToggleNeko: () => void
  onOpenContact: () => void
  onClose: () => void
}

export default function NotificationShade({
  open,
  theme,
  onThemeChange,
  showNeko,
  onToggleNeko,
  onOpenContact,
  onClose,
}: Props) {
  const [muted, setMuted] = useState(() => soundService.getMuted())
  const [hapticsOn, setHapticsOn] = useState(() => isHapticsEnabled())
  const [reduceMotion, setReduceMotion] = useState(
    () => typeof document !== 'undefined' && document.documentElement.getAttribute('data-reduce-motion') === 'true'
  )
  const [nowBuilding, setNowBuilding] = useState<NowBuildingItem[]>([])
  const [ghStats, setGhStats] = useState<{ repos: number | null; stars: number | null; streak: string | null } | null>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const syncAudio = () => setMuted(soundService.getMuted())
    window.addEventListener('pushkaros-audio-change', syncAudio)
    return () => window.removeEventListener('pushkaros-audio-change', syncAudio)
  }, [])

  useEffect(() => {
    if (!open) {
      if (prevFocusRef.current) {
        prevFocusRef.current.focus?.()
        prevFocusRef.current = null
      }
      return
    }
    prevFocusRef.current = document.activeElement as HTMLElement | null
    shadeRef.current?.focus()

    portfolioApi.getNowBuilding().then(setNowBuilding).catch(() => {})
    portfolioApi
      .getGithubStats()
      .then(data => {
        if (data.repos !== null || data.stars !== null || data.streak !== null) {
          setGhStats(data)
        } else {
          setGhStats(null)
        }
      })
      .catch(() => setGhStats(null))
  }, [open])

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(theme)
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length]
    soundService.playClick()
    haptics.confirm()
    onThemeChange(next)
  }

  const toggleSound = () => {
    const next = !muted
    soundService.setMuted(next)
    setMuted(next)
    if (!next) soundService.playClick()
    haptics.confirm()
  }

  const toggleHaptics = () => {
    const next = !hapticsOn
    setHapticsEnabled(next)
    setHapticsOn(next)
    if (next) haptics.confirm()
  }

  const toggleReduceMotion = () => {
    const next = !reduceMotion
    setReduceMotion(next)
    if (next) {
      document.documentElement.setAttribute('data-reduce-motion', 'true')
    } else {
      document.documentElement.removeAttribute('data-reduce-motion')
    }
    soundService.playClick()
    haptics.confirm()
  }

  const handleLock = () => {
    haptics.confirm()
    onClose()
    setTimeout(() => {
      window.dispatchEvent(new Event('pushkaros-lock'))
    }, 120)
  }

  const tiles = [
    {
      id: 'theme',
      label: 'Theme',
      sub: THEME_LABELS[theme],
      active: true,
      icon: <Palette size={17} />,
      onClick: cycleTheme,
    },
    {
      id: 'sound',
      label: 'Sound',
      sub: muted ? 'Muted' : 'On',
      active: !muted,
      icon: muted ? <VolumeX size={17} /> : <Volume2 size={17} />,
      onClick: toggleSound,
    },
    {
      id: 'neko',
      label: 'Neko',
      sub: showNeko ? 'Shown' : 'Hidden',
      active: showNeko,
      icon: <Cat size={17} />,
      onClick: () => {
        soundService.playClick()
        haptics.confirm()
        onToggleNeko()
      },
    },
    {
      id: 'haptics',
      label: 'Haptics',
      sub: hapticsOn ? 'On' : 'Off',
      active: hapticsOn,
      icon: <Vibrate size={17} />,
      onClick: toggleHaptics,
    },
    {
      id: 'motion',
      label: 'Motion',
      sub: reduceMotion ? 'Reduced' : 'Normal',
      active: reduceMotion,
      icon: <Accessibility size={17} />,
      onClick: toggleReduceMotion,
    },
    {
      id: 'lock',
      label: 'Lock',
      sub: 'Screen',
      active: false,
      icon: <Lock size={17} />,
      onClick: handleLock,
    },
  ]

  return (
    <AnimatePresence>
      {open && (
        <ShadeOverlay
          key="notification-shade-overlay"
          shadeRef={shadeRef}
          reduceMotion={reduceMotion}
          tiles={tiles}
          nowBuilding={nowBuilding}
          ghStats={ghStats}
          onClose={onClose}
          onOpenContact={onOpenContact}
        />
      )}
    </AnimatePresence>
  )
}

interface ShadeOverlayProps {
  shadeRef: React.RefObject<HTMLDivElement | null>
  reduceMotion: boolean
  tiles: { id: string; label: string; sub: string; active: boolean; icon: React.ReactNode; onClick: () => void }[]
  nowBuilding: NowBuildingItem[]
  ghStats: { repos: number | null; stars: number | null; streak: string | null } | null
  onClose: () => void
  onOpenContact: () => void
}

function ShadeOverlay({
  shadeRef,
  reduceMotion,
  tiles,
  nowBuilding,
  ghStats,
  onClose,
  onOpenContact,
}: ShadeOverlayProps) {
  const isPresent = useIsPresent()

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Notification shade and quick settings"
      aria-hidden={!isPresent}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduceMotion ? 0.08 : 0.18, ease: 'easeIn' } }}
      transition={{ duration: reduceMotion ? 0.1 : 0.18 }}
      onClick={() => { if (isPresent) onClose() }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(6, 13, 24, 0.55)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        pointerEvents: isPresent ? 'auto' : 'none',
      }}
    >
      <motion.div
        ref={shadeRef}
        tabIndex={-1}
        drag={isPresent ? 'y' : false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 1, bottom: 0.08 }}
        onDragEnd={(_, info) => {
          if (isPresent && (info.offset.y < -48 || info.velocity.y < -260)) {
            onClose()
          }
        }}
        initial={reduceMotion ? { opacity: 0 } : { y: '-100%' }}
        animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
        exit={
          reduceMotion
            ? { opacity: 0, transition: { duration: 0.08, ease: 'easeIn' } }
            : { y: '-100%', transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }
        }
        transition={
          reduceMotion
            ? { duration: 0.12 }
            : { type: 'spring', stiffness: 360, damping: 36 }
        }
        onClick={e => e.stopPropagation()}
        className="mobile-scroll"
        style={{
          maxHeight: '88dvh',
          paddingTop: 'calc(40px + env(safe-area-inset-top))',
          paddingLeft: 'max(14px, env(safe-area-inset-left))',
          paddingRight: 'max(14px, env(safe-area-inset-right))',
          paddingBottom: 14,
          background: 'var(--bg-topbar)',
          color: 'var(--text-topbar)',
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          boxShadow: '0 18px 48px rgba(0,0,0,0.45)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          outline: 'none',
          pointerEvents: isPresent ? 'auto' : 'none',
        }}
      >
        {/* Quick Settings Grid (3x2) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 8,
          }}
        >
          {tiles.map(tile => (
            <button
              key={tile.id}
              type="button"
              disabled={!isPresent}
              data-qs-active={tile.active ? 'true' : undefined}
              onClick={tile.onClick}
              style={{
                minHeight: 62,
                borderRadius: 16,
                padding: '10px 10px',
                border: tile.active
                  ? '1px solid transparent'
                  : '1px solid rgba(255,255,255,0.1)',
                background: tile.active
                  ? 'var(--blue-primary)'
                  : 'rgba(255,255,255,0.07)',
                color: tile.active ? '#fff' : 'var(--text-topbar)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 4,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background-color 0.25s ease, color 0.25s ease',
              }}
            >
              {tile.icon}
              <div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, fontWeight: 600, lineHeight: 1.15 }}>
                  {tile.label}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, opacity: 0.8 }}>
                  {tile.sub}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Notification Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            disabled={!isPresent}
            onClick={() => {
              haptics.tick()
              onClose()
              onOpenContact()
            }}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '12px 14px',
              borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.09)',
              background: 'rgba(255,255,255,0.06)',
              color: 'var(--text-topbar)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--mint)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <MessageSquare size={16} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600 }}>
                Open to work, message me
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, opacity: 0.72 }}>
                Tap to open Contact
              </div>
            </div>
          </button>

          {nowBuilding.length > 0 && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.05)',
              }}
            >
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                Now building
              </div>
              {nowBuilding.slice(0, 3).map(item => (
                <div
                  key={item.id}
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 11.5,
                    opacity: 0.78,
                    marginBottom: 3,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                  }}
                >
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      background: 'var(--blue-sky)',
                      flexShrink: 0,
                    }}
                  />
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          )}

          {ghStats && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 600 }}>
                GitHub stats
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.8 }}>
                {[
                  ghStats.repos !== null ? `${ghStats.repos} repos` : null,
                  ghStats.stars !== null ? `${ghStats.stars} stars` : null,
                  ghStats.streak !== null ? `${ghStats.streak} streak` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          )}
        </div>

        {/* Drag Handle */}
        <div
          onTouchStart={e => {
            (e.currentTarget as HTMLDivElement).dataset.startY = String(e.touches[0].clientY)
          }}
          onTouchMove={e => {
            const startY = Number((e.currentTarget as HTMLDivElement).dataset.startY || 0)
            if (isPresent && startY > 0 && e.touches[0].clientY - startY < -18) {
              (e.currentTarget as HTMLDivElement).dataset.startY = ''
              onClose()
            }
          }}
          style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '10px 0 4px 0',
            touchAction: 'none',
            cursor: 'grab',
          }}
        >
          <div
            style={{
              width: 44,
              height: 4,
              borderRadius: 999,
              background: 'rgba(255,255,255,0.34)',
            }}
          />
        </div>
      </motion.div>
    </motion.div>
  )
}
