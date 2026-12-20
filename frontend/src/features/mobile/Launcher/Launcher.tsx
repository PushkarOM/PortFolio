import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import ClockWidget from './ClockWidget'
import SearchPill from './SearchPill'
import AppGrid from './AppGrid'
import Dock from './Dock'
import WidgetsPage from './WidgetsPage'
import type { MobileAppDef } from '../apps'

interface Props {
  showNeko: boolean
  onLaunch: (app: MobileAppDef, origin: { x: number; y: number }) => void
  onOpenSearch: () => void
  onOpenShade: () => void
}

export default function Launcher({
  showNeko,
  onLaunch,
  onOpenSearch,
  onOpenShade,
}: Props) {
  const [page, setPage] = useState<0 | 1>(0)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const reduced =
    typeof window !== 'undefined' &&
    (document.documentElement.getAttribute('data-reduce-motion') === 'true' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y
    const startY = touchStartRef.current.y
    touchStartRef.current = null

    // Ignore horizontal swipes (handled by framer-motion drag)
    if (Math.abs(dx) > Math.abs(dy)) return

    if (page === 0 && dy < -56) {
      onOpenSearch()
    } else if (startY < 140 && dy > 56) {
      onOpenShade()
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
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Horizontal pager */}
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
        <motion.div
          drag="x"
          dragDirectionLock
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.22}
          animate={{ x: page === 0 ? '0%' : '-50%' }}
          transition={
            reduced
              ? { duration: 0.15 }
              : { type: 'spring', stiffness: 320, damping: 32 }
          }
          onDragEnd={(_, info) => {
            if (info.offset.x < -55 || info.velocity.x < -300) {
              setPage(1)
            } else if (info.offset.x > 55 || info.velocity.x > 300) {
              setPage(0)
            }
          }}
          style={{
            display: 'flex',
            width: '200%',
            height: '100%',
            touchAction: 'pan-y',
          }}
        >
          {/* Page 0: Home screen */}
          <div
            className="mobile-scroll"
            style={{
              width: '50%',
              height: '100%',
              padding: '6px 18px 24px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <ClockWidget />
            <SearchPill onOpen={onOpenSearch} />
            <AppGrid onLaunch={onLaunch} />
          </div>

          {/* Page 1: Widgets page */}
          <div style={{ width: '50%', height: '100%' }}>
            <WidgetsPage />
          </div>
        </motion.div>
      </div>

      {/* Page indicator dots */}
      <div
        role="tablist"
        aria-label="Home screen pages"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '4px 0 8px 0',
          flexShrink: 0,
        }}
      >
        {[0, 1].map(idx => (
          <button
            key={idx}
            type="button"
            role="tab"
            aria-selected={page === idx}
            aria-label={idx === 0 ? 'Home apps page' : 'Widgets page'}
            onClick={() => setPage(idx as 0 | 1)}
            style={{
              width: page === idx ? 18 : 7,
              height: 7,
              borderRadius: 999,
              border: 'none',
              padding: 0,
              background: page === idx ? 'var(--blue-primary)' : 'var(--border-window)',
              cursor: 'pointer',
              transition: 'width 0.2s ease, background-color 0.2s ease',
            }}
          />
        ))}
      </div>

      {/* Favorites Dock + perched Neko */}
      <Dock showNeko={showNeko} onLaunch={onLaunch} />
    </div>
  )
}
