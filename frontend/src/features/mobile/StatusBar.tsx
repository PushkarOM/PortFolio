import { useState, useEffect, useRef } from 'react'
import { Wifi, Volume2, VolumeX } from 'lucide-react'
import { BatteryIndicator } from '../desktop/components/TopBar'
import { soundService } from '../../shared/services/soundService'

interface Props {
  onOpenShade: () => void
  onShadeDrag?: (deltaY: number) => void
  transparent?: boolean
}

export default function StatusBar({ onOpenShade, transparent = false }: Props) {
  const [time, setTime] = useState(() => new Date())
  const [muted, setMuted] = useState(() => soundService.getMuted())
  const [activeTrack, setActiveTrack] = useState(() => soundService.getActiveTrack())
  const touchStartYRef = useRef<number | null>(null)
  const openedBySwipeRef = useRef(false)

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 15000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const syncAudio = () => {
      setMuted(soundService.getMuted())
      setActiveTrack(soundService.getActiveTrack())
    }
    window.addEventListener('pushkaros-audio-change', syncAudio)
    return () => window.removeEventListener('pushkaros-audio-change', syncAudio)
  }, [])

  const fmt = time.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY
    openedBySwipeRef.current = false
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null || openedBySwipeRef.current) return
    const dy = e.touches[0].clientY - touchStartYRef.current
    if (dy > 12) {
      openedBySwipeRef.current = true
      touchStartYRef.current = null
      onOpenShade()
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current !== null && !openedBySwipeRef.current) {
      const dy = e.changedTouches[0].clientY - touchStartYRef.current
      if (dy > 10) {
        openedBySwipeRef.current = true
        onOpenShade()
      }
    }
    touchStartYRef.current = null
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (openedBySwipeRef.current) {
          openedBySwipeRef.current = false
          return
        }
        onOpenShade()
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-label="Open notification shade and quick settings"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 80,
        width: '100%',
        height: 'calc(28px + env(safe-area-inset-top))',
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'max(14px, env(safe-area-inset-left))',
        paddingRight: 'max(14px, env(safe-area-inset-right))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: transparent
          ? 'color-mix(in srgb, var(--bg-topbar) 92%, transparent)'
          : 'var(--bg-topbar)',
        backdropFilter: transparent ? 'blur(12px)' : undefined,
        WebkitBackdropFilter: transparent ? 'blur(12px)' : undefined,
        border: 'none',
        borderBottom: transparent
          ? '1px solid rgba(255,255,255,0.08)'
          : '1px solid rgba(255,255,255,0.06)',
        color: 'var(--text-topbar)',
        fontFamily: 'var(--font-mono)',
        fontSize: 11,
        lineHeight: 1,
        cursor: 'pointer',
        touchAction: 'none',
        transition: 'background-color 0.25s ease',
      }}
    >
      <span style={{ fontWeight: 600, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
        {fmt}
      </span>

      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {muted ? (
          <VolumeX size={13} strokeWidth={2} style={{ opacity: 0.65 }} />
        ) : (
          <Volume2
            size={13}
            strokeWidth={2}
            style={{ opacity: activeTrack >= 0 ? 1 : 0.72, color: activeTrack >= 0 ? 'var(--blue-sky)' : undefined }}
          />
        )}
        <Wifi size={13} strokeWidth={2} style={{ opacity: 0.8 }} />
        <BatteryIndicator />
      </span>
    </button>
  )
}
