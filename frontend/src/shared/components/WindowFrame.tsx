import React, { useState, useEffect, useRef } from 'react'
import { motion, useIsPresent } from 'framer-motion'
import { useWindowManager, WindowId } from '../../context/WindowContext'
import PixelDissolveOverlay from './PixelDissolveOverlay'
import { useIsMobile } from '../hooks/useIsMobile'
import { DESKTOP_ICON_GUTTER } from '../../features/desktop/components/DesktopIcons'

interface WindowFrameProps {
  id: WindowId
  title: string
  zIndex: number
  isOpen: boolean
  isMinimized: boolean
  isMaximized: boolean
  x: number
  y: number
  width: number
  height: number
  spawnOrigin?: { x: number; y: number }
  children: React.ReactNode
}

export default function WindowFrame({
  id,
  title,
  zIndex,
  isOpen,
  isMinimized,
  isMaximized,
  x,
  y,
  width,
  height,
  spawnOrigin,
  children,
}: WindowFrameProps) {
  const {
    closeWindow,
    minimizeWindow,
    maximizeWindow,
    focusWindow,
    updateWindowPosition,
    updateWindowSize,
    activeWindowId,
  } = useWindowManager()


  const [localWidth, setLocalWidth] = useState(width)
  const [localHeight, setLocalHeight] = useState(height)
  const [localX, setLocalX] = useState(x)
  const [localY, setLocalY] = useState(y)
  const isMobile = useIsMobile()
  const [vpSize, setVpSize] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1440, h: 900 }
  )

  useEffect(() => {
    const onResize = () => setVpSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const isDraggingRef = React.useRef(false)
  const posRef = React.useRef({ x, y })
  // Tracks live resize dimensions so handleMouseUp reads the final size, not stale useState
  const sizeRef = useRef({ width: localWidth, height: localHeight })

  // Sync size changes from CMS / Context
  useEffect(() => {
    setLocalWidth(width)
    setLocalHeight(height)
  }, [width, height])

  // Sync position changes from context when not dragging
  useEffect(() => {
    if (!isDraggingRef.current) {
      posRef.current = { x, y }
      setLocalX(x)
      setLocalY(y)
    }
  }, [x, y])

  // Custom dragging handler using PointerEvents
  const handleDragPointerDown = (e: React.PointerEvent) => {
    if (!isOpen || showMaximized) return
    if (e.button !== 0) return // left click only

    e.preventDefault()
    e.stopPropagation()
    if (!isFocused) focusWindow(id)

    isDraggingRef.current = true
    const startX = e.clientX
    const startY = e.clientY
    const startWindowX = posRef.current.x
    const startWindowY = posRef.current.y

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX
      const deltaY = moveEvent.clientY - startY
      const newX = startWindowX + deltaX
      // Constrain window top to prevent it from going under/above top bar (36px)
      const newY = Math.max(36, startWindowY + deltaY)

      posRef.current = { x: newX, y: newY }
      setLocalX(newX)
      setLocalY(newY)
    }

    const handlePointerUp = () => {
      isDraggingRef.current = false
      document.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('pointerup', handlePointerUp)
      updateWindowPosition(id, posRef.current.x, posRef.current.y)
    }

    document.addEventListener('pointermove', handlePointerMove)
    document.addEventListener('pointerup', handlePointerUp)
  }

  // Mouse resizing handler
  const handleResizeMouseDown = (e: React.MouseEvent) => {
    if (!isOpen) return
    e.preventDefault()
    e.stopPropagation()
    if (!isFocused) focusWindow(id)

    const startWidth = localWidth
    const startHeight = localHeight
    const startX = e.clientX
    const startY = e.clientY

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX
      const deltaY = moveEvent.clientY - startY
      const newWidth = Math.max(320, startWidth + deltaX)
      const newHeight = Math.max(240, startHeight + deltaY)
      sizeRef.current = { width: newWidth, height: newHeight }
      setLocalWidth(newWidth)
      setLocalHeight(newHeight)
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      // Read from ref so we get the actual final size, not the stale useState closure value
      updateWindowSize(id, sizeRef.current.width, sizeRef.current.height)
    };

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  const isPresent = useIsPresent()
  const isFocused = activeWindowId === id
  const showMaximized = isMaximized || isMobile
  const isInteractive = isPresent && isOpen && !isMinimized

  const isTabletClamp = !showMaximized && vpSize.w >= 768 && vpSize.w < 1024
  const frameWidth = isTabletClamp
    ? Math.min(localWidth, Math.max(320, vpSize.w - DESKTOP_ICON_GUTTER - 16))
    : localWidth
  const frameHeight = isTabletClamp
    ? Math.min(localHeight, Math.max(240, vpSize.h - 36 - 68 - 16))
    : localHeight
  const frameX = isTabletClamp
    ? Math.max(DESKTOP_ICON_GUTTER, Math.min(localX, Math.max(DESKTOP_ICON_GUTTER, vpSize.w - frameWidth - 16)))
    : localX
  const frameY = isTabletClamp
    ? Math.max(36, Math.min(localY, Math.max(36, vpSize.h - frameHeight - 68 - 12)))
    : localY

  const getTransformOrigin = () => {
    if (!spawnOrigin) return 'center center'
    const windowLeft = showMaximized ? 0 : frameX
    const windowTop = showMaximized ? 36 : frameY
    const relX = spawnOrigin.x - windowLeft
    const relY = spawnOrigin.y - windowTop
    return `${relX}px ${relY}px`
  }

  return (
    <motion.div
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
      style={{
        position: 'absolute',
        left: showMaximized ? 0 : frameX,
        top: showMaximized ? 36 : frameY, // 36px offset for TopBar
        width: showMaximized ? '100%' : frameWidth,
        height: isMaximized
          ? 'calc(100dvh - 36px)'
          : showMaximized
          ? 'calc(100dvh - 36px - 68px)'
          : frameHeight,
        zIndex: zIndex,
        display: 'flex',
        flexDirection: 'column',
        pointerEvents: isInteractive ? 'auto' : 'none',
        transformOrigin: getTransformOrigin(),
      }}
      onMouseDown={() => { if (isInteractive && !isFocused) focusWindow(id) }}
      className={`window ${isFocused ? 'glow-blue' : ''}`}
    >
      <PixelDissolveOverlay />

      {/* Title bar */}
      <div
        className="window-title-bar"
        onPointerDown={handleDragPointerDown}
        style={{
          cursor: showMaximized ? 'default' : 'grab',
          background: isFocused ? 'var(--bg-topbar)' : '#1a2233',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="window-title">{title}</span>
        </div>
        
        <div style={{ display: 'flex', height: '100%' }}>
          <button
            className="window-control"
            onClick={() => minimizeWindow(id)}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            title="Minimize"
          >
            &#x2014;
          </button>
          <button
            className="window-control"
            onClick={() => maximizeWindow(id)}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            title="Maximize"
          >
            &#x25A1;
          </button>
          <button
            className="window-control close"
            onClick={() => closeWindow(id)}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            title="Close"
          >
            &#x2715;
          </button>
        </div>
      </div>

      {/* Content wrapper */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--bg-window)' }}>
        {children}
      </div>

      {/* Resize handle (bottom right) */}
      {!showMaximized && (
        <div
          onMouseDown={handleResizeMouseDown}
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: 14,
            height: 14,
            cursor: 'se-resize',
            zIndex: 9999,
            background: 'linear-gradient(135deg, transparent 40%, var(--border-window) 40%, var(--border-window) 60%, transparent 60%, transparent 70%, var(--border-window) 70%)',
          }}
        />
      )}
    </motion.div>
  )
}
