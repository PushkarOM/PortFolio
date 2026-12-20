import { useEffect, useRef } from 'react'
import { DOCK_APPS, type MobileAppDef } from '../apps'
import AppIcon from './AppIcon'
import { haptics } from '../haptics'
import { soundService } from '../../../shared/services/soundService'

const IDLE_FRAMES = Array.from({ length: 7 }, (_, i) => `/sprites/cat/idle_${i + 1}.png`)
const HAPPY_FRAMES = Array.from({ length: 5 }, (_, i) => `/sprites/cat/happy_${i + 1}.png`)
const HEART_ICON = '/sprites/cat/heart_icon.png'
const ALL_PATHS = [...IDLE_FRAMES, ...HAPPY_FRAMES, HEART_ICON]

const CAT_SIZE = 72
const SCALE = 0.56

function PerchedNeko() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imagesRef = useRef<Record<string, HTMLImageElement>>({})
  const modeRef = useRef<'IDLE' | 'HAPPY'>('IDLE')
  const stepRef = useRef(0)
  const stepMsRef = useRef(0)
  const happyElapsedRef = useRef(0)
  const pausingRef = useRef(true)
  const pauseMsRef = useRef(0)
  const pauseDurRef = useRef(2400)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false

    const draw = (path: string, withHeart: number | null) => {
      const img = imagesRef.current[path]
      if (!img || !img.complete) return
      const dw = Math.round(img.width * SCALE)
      const dh = Math.round(img.height * SCALE)
      const dx = Math.round((CAT_SIZE - dw) / 2)
      const dy = Math.round(CAT_SIZE - dh)
      ctx.clearRect(0, 0, CAT_SIZE, CAT_SIZE)
      ctx.drawImage(img, dx, dy, dw, dh)

      if (withHeart !== null) {
        const heart = imagesRef.current[HEART_ICON]
        if (heart && heart.complete) {
          const hw = Math.round(heart.width * 0.25)
          const hh = Math.round(heart.height * 0.25)
          const hx = Math.round((CAT_SIZE - hw) / 2 + 8)
          const hy = Math.round(dy - hh - 2 - withHeart * 12)
          const alpha = withHeart < 0.2 ? withHeart / 0.2 : withHeart > 0.75 ? Math.max(0, (1 - withHeart) / 0.25) : 1
          ctx.save()
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
          ctx.drawImage(heart, hx, hy, hw, hh)
          ctx.restore()
        }
      }
    }

    ALL_PATHS.forEach(path => {
      const img = new Image()
      img.src = path
      img.onload = () => {
        imagesRef.current[path] = img
        if (path === IDLE_FRAMES[0]) draw(IDLE_FRAMES[0], null)
      }
    })

    const reduced =
      document.documentElement.getAttribute('data-reduce-motion') === 'true' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reduced) return

    let rafId: number | null = null
    let lastTs = performance.now()

    const tick = (ts: number) => {
      const dt = Math.min(ts - lastTs, 64)
      lastTs = ts

      if (modeRef.current === 'HAPPY') {
        happyElapsedRef.current += dt
        stepMsRef.current += dt
        if (stepMsRef.current >= 150) {
          stepMsRef.current -= 150
          if (stepRef.current + 1 >= HAPPY_FRAMES.length) {
            modeRef.current = 'IDLE'
            stepRef.current = 0
            happyElapsedRef.current = 0
            pausingRef.current = true
            pauseMsRef.current = 0
          } else {
            stepRef.current += 1
          }
        }
        const prog = Math.min(1, happyElapsedRef.current / (HAPPY_FRAMES.length * 150))
        draw(HAPPY_FRAMES[Math.min(stepRef.current, HAPPY_FRAMES.length - 1)], prog)
      } else if (pausingRef.current) {
        pauseMsRef.current += dt
        if (pauseMsRef.current >= pauseDurRef.current) {
          pausingRef.current = false
          stepRef.current = 0
          stepMsRef.current = 0
        }
        draw(IDLE_FRAMES[0], null)
      } else {
        stepMsRef.current += dt
        if (stepMsRef.current >= 280) {
          stepMsRef.current -= 280
          if (stepRef.current + 1 >= IDLE_FRAMES.length) {
            stepRef.current = 0
            pausingRef.current = true
            pauseMsRef.current = 0
            pauseDurRef.current = 2000 + Math.random() * 2000
          } else {
            stepRef.current += 1
          }
        }
        draw(IDLE_FRAMES[stepRef.current], null)
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={CAT_SIZE}
      height={CAT_SIZE}
      aria-label="Pet Neko"
      role="button"
      tabIndex={0}
      onClick={() => {
        soundService.playClick()
        haptics.tick()
        modeRef.current = 'HAPPY'
        stepRef.current = 0
        stepMsRef.current = 0
        happyElapsedRef.current = 0
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          modeRef.current = 'HAPPY'
          stepRef.current = 0
          stepMsRef.current = 0
          happyElapsedRef.current = 0
        }
      }}
      style={{
        position: 'absolute',
        bottom: 'calc(100% - 14px)',
        right: 18,
        width: CAT_SIZE,
        height: CAT_SIZE,
        imageRendering: 'pixelated',
        cursor: 'pointer',
        pointerEvents: 'auto',
        zIndex: 15,
      }}
    />
  )
}

interface Props {
  showNeko: boolean
  compact?: boolean
  onLaunch: (app: MobileAppDef, origin: { x: number; y: number }) => void
}

export default function Dock({ showNeko, compact = false, onLaunch }: Props) {
  return (
    <div
      style={{
        position: 'relative',
        margin: compact ? '0 auto 6px auto' : '0 14px 12px 14px',
        width: compact ? 'min(340px, calc(100% - 28px))' : undefined,
        flexShrink: 0,
      }}
    >
      {showNeko && !compact && <PerchedNeko />}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          justifyItems: 'center',
          alignItems: 'center',
          padding: compact ? '5px 10px' : '8px 10px',
          borderRadius: compact ? 18 : 22,
          background: 'var(--bg-dock)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-dock)',
          position: 'relative',
          zIndex: 16,
        }}
      >
        {DOCK_APPS.map(app => (
          <AppIcon key={app.id} app={app} showLabel={false} size={compact ? 42 : 50} onLaunch={onLaunch} />
        ))}
      </div>
    </div>
  )
}
