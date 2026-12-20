import React, { useState, useEffect, useRef } from 'react'
import { motion, useIsPresent } from 'framer-motion'
import { ArrowLeft, MoreVertical } from 'lucide-react'
import type { WindowId } from '../../context/WindowContext'
import { MOBILE_APP_TITLES } from './apps'
import { haptics } from './haptics'
import { soundService } from '../../shared/services/soundService'

interface Props {
  id: WindowId
  zIndex: number
  spawnOrigin?: { x: number; y: number }
  onBack: () => void
  onClose: () => void
  children: React.ReactNode
}

function shouldReduceMotion(): boolean {
  if (typeof window === 'undefined') return false
  if (document.documentElement.getAttribute('data-reduce-motion') === 'true') return true
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export default function AppScreen({
  id,
  zIndex,
  spawnOrigin,
  onBack,
  onClose,
  children,
}: Props) {
  const isPresent = useIsPresent()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const reduced = shouldReduceMotion()

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [menuOpen])

  const transformOrigin = spawnOrigin
    ? `${spawnOrigin.x}px ${spawnOrigin.y}px`
    : 'center center'

  const title = MOBILE_APP_TITLES[id] || id

  return (
    <motion.div
      role="region"
      aria-label={title}
      initial={reduced ? { opacity: 0 } : { scale: 0.72, opacity: 0, borderRadius: 28 }}
      animate={reduced ? { opacity: 1 } : { scale: 1, opacity: 1, borderRadius: 0 }}
      exit={reduced ? { opacity: 0 } : { scale: 0.78, opacity: 0, borderRadius: 28 }}
      transition={
        reduced
          ? { duration: 0.16, ease: 'easeOut' }
          : { duration: 0.24, ease: [0.2, 0, 0, 1] }
      }
      style={{
        position: 'fixed',
        top: 'calc(28px + env(safe-area-inset-top))',
        bottom: 'calc(48px + env(safe-area-inset-bottom))',
        left: 0,
        right: 0,
        zIndex: 20 + Math.min(zIndex, 18),
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-window)',
        overflow: 'hidden',
        transformOrigin,
        pointerEvents: isPresent ? 'auto' : 'none',
        boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
      }}
    >
      {/* Android App Bar */}
      <div
        style={{
          height: 52,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          paddingLeft: 'max(4px, env(safe-area-inset-left))',
          paddingRight: 'max(4px, env(safe-area-inset-right))',
          background: 'var(--bg-topbar)',
          color: 'var(--text-topbar)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          position: 'relative',
          zIndex: 5,
        }}
      >
        <button
          type="button"
          aria-label="Back"
          onClick={() => {
            soundService.playClick()
            haptics.tick()
            onBack()
          }}
          style={{
            width: 48,
            height: 48,
            background: 'none',
            border: 'none',
            color: 'inherit',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={20} strokeWidth={2} />
        </button>

        <h1
          style={{
            flex: 1,
            margin: 0,
            fontSize: 16,
            fontFamily: 'var(--font-display)',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            color: 'inherit',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </h1>

        <div ref={menuRef} style={{ position: 'relative', flexShrink: 0 }}>
          <button
            type="button"
            aria-label="App options"
            onClick={() => {
              soundService.playClick()
              haptics.tick()
              setMenuOpen(o => !o)
            }}
            style={{
              width: 48,
              height: 48,
              background: 'none',
              border: 'none',
              color: 'inherit',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <MoreVertical size={19} strokeWidth={2} />
          </button>

          {menuOpen && (
            <div
              role="menu"
              style={{
                position: 'absolute',
                top: 44,
                right: 8,
                minWidth: 148,
                background: 'var(--bg-window)',
                border: '1px solid var(--border-window)',
                borderRadius: 10,
                boxShadow: '0 8px 28px rgba(0,0,0,0.35)',
                padding: 4,
                zIndex: 20,
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  haptics.tick()
                  onClose()
                }}
                style={{
                  width: '100%',
                  minHeight: 44,
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-body)',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Close app
              </button>
            </div>
          )}
        </div>
      </div>

      {/* App body */}
      <div
        className="mobile-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </motion.div>
  )
}
