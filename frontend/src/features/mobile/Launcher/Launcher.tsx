import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, useMotionValue, animate } from 'framer-motion'
import ClockWidget from './ClockWidget'
import SearchPill from './SearchPill'
import AppGrid from './AppGrid'
import Dock from './Dock'
import WidgetsPage from './WidgetsPage'
import { haptics } from '../haptics'
import type { MobileAppDef } from '../apps'

interface Props {
  showNeko: boolean
  resetSignal: number
  onLaunch: (app: MobileAppDef, origin: { x: number; y: number }) => void
  onOpenSearch: () => void
  onOpenShade: () => void
}

const SLOP_PX = 8
const RUBBER_BAND = 0.25

function isReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return (
    document.documentElement.getAttribute('data-reduce-motion') === 'true' ||
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  )
}

export default function Launcher({
  showNeko,
  resetSignal,
  onLaunch,
  onOpenSearch,
  onOpenShade,
}: Props) {
  const [page, setPage] = useState<0 | 1>(0)
  const pageRef = useRef<0 | 1>(0)
  pageRef.current = page

  const [isLandscape, setIsLandscape] = useState(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(max-height: 500px) and (orientation: landscape)').matches ?? false)
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mql = window.matchMedia('(max-height: 500px) and (orientation: landscape)')
    const onChange = (e: MediaQueryListEvent) => setIsLandscape(e.matches)
    setIsLandscape(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  const viewportRef = useRef<HTMLDivElement>(null)
  const page0ScrollRef = useRef<HTMLDivElement>(null)
  const page1ScrollRef = useRef<HTMLDivElement>(null)
  const widthRef = useRef<number>(typeof window !== 'undefined' ? window.innerWidth : 390)
  const x = useMotionValue(0)
  const suppressClickRef = useRef(false)
  const animControlsRef = useRef<ReturnType<typeof animate> | null>(null)

  const onOpenSearchRef = useRef(onOpenSearch)
  onOpenSearchRef.current = onOpenSearch
  const onOpenShadeRef = useRef(onOpenShade)
  onOpenShadeRef.current = onOpenShade

  const snapToPage = useCallback(
    (target: 0 | 1, emitHaptic = false) => {
      const prev = pageRef.current
      pageRef.current = target
      setPage(target)
      if (emitHaptic && prev !== target) haptics.tick()

      animControlsRef.current?.stop()
      const dest = -target * widthRef.current
      if (isReducedMotion()) {
        x.set(dest)
      } else {
        animControlsRef.current = animate(x, dest, {
          type: 'spring',
          stiffness: 400,
          damping: 36,
          mass: 0.85,
        })
      }
    },
    [x]
  )

  // Reset launcher smoothly back to page 0 (apps) whenever Home is pressed
  const lastResetRef = useRef(resetSignal)
  useEffect(() => {
    if (resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal
      if (pageRef.current !== 0) {
        snapToPage(0, false)
      }
      page0ScrollRef.current?.scrollTo({ top: 0, behavior: isReducedMotion() ? 'auto' : 'smooth' })
    }
  }, [resetSignal, snapToPage])

  // Keep pager offset aligned with viewport width across resizes and orientation changes
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return

    const syncWidth = () => {
      const w = el.clientWidth || window.innerWidth
      if (w <= 0) return
      widthRef.current = w
      animControlsRef.current?.stop()
      x.set(-pageRef.current * w)
    }

    syncWidth()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncWidth) : null
    ro?.observe(el)
    window.addEventListener('resize', syncWidth)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', syncWidth)
      animControlsRef.current?.stop()
    }
  }, [x])

  // Native non-passive touch handler for crisp 1:1 horizontal finger tracking
  // and reliable direction locking alongside vertical page scrolling.
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return

    let active = false
    let startX = 0
    let startY = 0
    let lastX = 0
    let lastTime = 0
    let vx = 0 // px/ms
    let startTime = 0
    let startScrollTop = 0
    let intent: 'x' | 'y' | null = null

    const getActiveScroller = () =>
      pageRef.current === 0 ? page0ScrollRef.current : page1ScrollRef.current

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      animControlsRef.current?.stop()
      const t = e.touches[0]
      active = true
      startX = t.clientX
      startY = t.clientY
      lastX = t.clientX
      lastTime = performance.now()
      startTime = lastTime
      vx = 0
      intent = null
      startScrollTop = getActiveScroller()?.scrollTop ?? 0
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!active || e.touches.length !== 1) return
      const t = e.touches[0]
      const dx = t.clientX - startX
      const dy = t.clientY - startY

      if (intent === null) {
        if (Math.hypot(dx, dy) < SLOP_PX) return
        // Slight bias toward horizontal makes natural diagonal thumb arcs feel effortless
        if (Math.abs(dx) >= Math.abs(dy) * 0.9) {
          intent = 'x'
        } else {
          intent = 'y'
          return
        }
      }

      if (intent !== 'x') return

      if (e.cancelable) e.preventDefault()

      const now = performance.now()
      const dt = now - lastTime
      if (dt > 0) {
        const instVx = (t.clientX - lastX) / dt
        // Smooth velocity slightly so the last touch jitter doesn't misfire
        vx = vx * 0.35 + instVx * 0.65
        lastX = t.clientX
        lastTime = now
      }

      const w = widthRef.current || window.innerWidth
      const minX = -w
      const maxX = 0
      const raw = -pageRef.current * w + dx

      let nextX = raw
      if (raw > maxX) {
        nextX = maxX + (raw - maxX) * RUBBER_BAND
      } else if (raw < minX) {
        nextX = minX + (raw - minX) * RUBBER_BAND
      }
      x.set(nextX)
    }

    const finishGesture = (clientX: number, clientY: number) => {
      if (!active) return
      active = false

      const dx = clientX - startX
      const dy = clientY - startY
      const elapsed = Math.max(1, performance.now() - startTime)
      const avgVy = dy / elapsed

      if (intent === 'x') {
        suppressClickRef.current = true
        window.setTimeout(() => {
          suppressClickRef.current = false
        }, 80)

        const w = widthRef.current || window.innerWidth
        const threshold = Math.min(54, w * 0.16)
        const flickVelocity = 0.22 // px/ms

        let target: 0 | 1 = pageRef.current
        if (pageRef.current === 0 && (dx < -threshold || (dx < -16 && vx < -flickVelocity))) {
          target = 1
        } else if (pageRef.current === 1 && (dx > threshold || (dx > 16 && vx > flickVelocity))) {
          target = 0
        }
        snapToPage(target, true)
      } else if (intent === 'y') {
        const scroller = getActiveScroller()
        const maxScroll = scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0
        const atTop = startScrollTop <= 2
        const atBottom = startScrollTop >= maxScroll - 4

        if (atTop && dy > 48 && startY < Math.max(180, window.innerHeight * 0.35)) {
          onOpenShadeRef.current()
        } else if (pageRef.current === 0 && atBottom && (dy < -48 || (dy < -28 && avgVy < -0.35))) {
          onOpenSearchRef.current()
        }
      }

      intent = null
    }

    const onTouchEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      if (!t) {
        active = false
        intent = null
        return
      }
      finishGesture(t.clientX, t.clientY)
    }

    const onTouchCancel = () => {
      if (!active) return
      active = false
      intent = null
      snapToPage(pageRef.current, false)
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    el.addEventListener('touchcancel', onTouchCancel, { passive: true })

    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchCancel)
    }
  }, [x, snapToPage])

  const handleClickCapture = (e: React.MouseEvent) => {
    if (suppressClickRef.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 'calc(28px + env(safe-area-inset-top))',
        bottom: 'calc(48px + env(safe-area-inset-bottom))',
        left: 0,
        right: 0,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Horizontal pager */}
      <div
        ref={viewportRef}
        onClickCapture={handleClickCapture}
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          position: 'relative',
          touchAction: 'pan-y',
        }}
      >
        <motion.div
          style={{
            x,
            display: 'flex',
            width: '200%',
            height: '100%',
            willChange: 'transform',
          }}
        >
          {/* Page 0: Home screen */}
          {isLandscape ? (
            <div
              style={{
                width: '50%',
                height: '100%',
                padding: '6px max(16px, env(safe-area-inset-right)) 6px max(16px, env(safe-area-inset-left))',
                display: 'grid',
                gridTemplateColumns: 'minmax(200px, 0.85fr) 1.15fr',
                gap: 16,
                alignItems: 'center',
                minHeight: 0,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 10,
                  minWidth: 0,
                }}
              >
                <ClockWidget compact />
                <SearchPill onOpen={onOpenSearch} />
              </div>
              <div
                ref={page0ScrollRef}
                className="mobile-scroll"
                style={{
                  height: '100%',
                  minHeight: 0,
                  paddingRight: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-start',
                }}
              >
                <AppGrid onLaunch={onLaunch} compact />
              </div>
            </div>
          ) : (
            <div
              ref={page0ScrollRef}
              className="mobile-scroll"
              style={{
                width: '50%',
                height: '100%',
                padding: '6px clamp(14px, 4vw, 22px) 24px clamp(14px, 4vw, 22px)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'clamp(12px, 3vh, 18px)',
                maxWidth: '100%',
              }}
            >
              <ClockWidget />
              <SearchPill onOpen={onOpenSearch} />
              <AppGrid onLaunch={onLaunch} />
            </div>
          )}

          {/* Page 1: Widgets page */}
          <div style={{ width: '50%', height: '100%' }}>
            <WidgetsPage scrollRef={page1ScrollRef} />
          </div>
        </motion.div>
      </div>

      {/* Page indicator dots */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          padding: '4px 0 8px 0',
          flexShrink: 0,
        }}
      >
        <div
          role="tablist"
          aria-label="Home screen pages"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            padding: '2px 8px',
            borderRadius: 999,
            background: 'color-mix(in srgb, var(--bg-topbar) 72%, transparent)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          {[0, 1].map(idx => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={page === idx}
              aria-label={idx === 0 ? 'Home apps page' : 'Widgets page'}
              onClick={() => snapToPage(idx as 0 | 1, true)}
              style={{
                minWidth: 24,
                height: 20,
                border: 'none',
                padding: 0,
                background: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  width: page === idx ? 18 : 7,
                  height: 7,
                  borderRadius: 999,
                  background: page === idx ? 'var(--blue-sky)' : 'rgba(255,255,255,0.5)',
                  transition: 'width 0.2s ease, background-color 0.2s ease',
                }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Favorites Dock + perched Neko */}
      <Dock showNeko={showNeko} compact={isLandscape} onLaunch={onLaunch} />
    </div>
  )
}
