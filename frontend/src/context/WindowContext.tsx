import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { soundService } from '../shared/services/soundService'
import { DESKTOP_ICON_GUTTER } from '../features/desktop/components/DesktopIcons'
import { useIsMobile } from '../shared/hooks/useIsMobile'

export type WindowId = 'home' | 'projects' | 'experience' | 'skills' | 'resume' | 'contact' | 'studio' | 'terminal'

export interface WindowInstance {
  id: WindowId
  title: string
  isOpen: boolean
  isMinimized: boolean
  isMaximized: boolean
  zIndex: number
  x: number
  y: number
  width: number
  height: number
  icon?: string
  spawnOrigin?: { x: number; y: number }
}

interface WindowContextType {
  windows: WindowInstance[]
  activeWindowId: WindowId | null
  openWindow: (id: WindowId) => void
  closeWindow: (id: WindowId) => void
  minimizeWindow: (id: WindowId) => void
  maximizeWindow: (id: WindowId) => void
  focusWindow: (id: WindowId) => void
  goHome: () => void
  closeAllWindows: () => void
  updateWindowPosition: (id: WindowId, x: number, y: number) => void
  updateWindowSize: (id: WindowId, width: number, height: number) => void
}

export const PATH_TO_WINDOW: Record<string, WindowId> = {
  '/': 'home',
  '/home': 'home',
  '/projects': 'projects',
  '/experience': 'experience',
  '/skills': 'skills',
  '/resume': 'resume',
  '/contact': 'contact',
  '/terminal': 'terminal',
  '/studio': 'studio',
  '/settings': 'studio',
}

export const WINDOW_TO_PATH: Record<WindowId, string> = {
  home: '/',
  projects: '/projects',
  experience: '/experience',
  skills: '/skills',
  resume: '/resume',
  contact: '/contact',
  terminal: '/terminal',
  studio: '/studio',
}

const WINDOW_TITLES: Record<WindowId, string> = {
  home: 'PushkarOS | AI & Software Engineer',
  projects: 'Projects | PushkarOS',
  experience: 'Experience | PushkarOS',
  skills: 'Skills | PushkarOS',
  resume: 'Resume | PushkarOS',
  contact: 'Contact | PushkarOS',
  terminal: 'Terminal | PushkarOS',
  studio: 'Studio CMS | PushkarOS',
}

const DEFAULT_WINDOWS: WindowInstance[] = [
  {
    id: 'home',
    title: 'C:\\PUSHKAR\\about_me.exe',
    isOpen: true,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 40,
    y: 60,
    width: 780,
    height: 480,
  },
  {
    id: 'projects',
    title: 'C:\\Projects',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 80,
    y: 90,
    width: 820,
    height: 520,
  },
  {
    id: 'experience',
    title: 'C:\\Experience\\timeline.md',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 120,
    y: 120,
    width: 600,
    height: 460,
  },
  {
    id: 'skills',
    title: 'C:\\Skills\\stack.sh',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 160,
    y: 150,
    width: 640,
    height: 440,
  },
  {
    id: 'resume',
    title: 'C:\\Resume\\pushkar_resume.pdf',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 200,
    y: 80,
    width: 700,
    height: 550,
  },
  {
    id: 'contact',
    title: 'C:\\Contact\\compose_message.exe',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 240,
    y: 180,
    width: 640,
    height: 420,
  },
  {
    id: 'terminal',
    title: 'C:\\PUSHKAR\\terminal.exe',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 100,
    y: 240,
    width: 620,
    height: 380,
  },
  {
    id: 'studio',
    title: 'C:\\PUSHKAR\\studio_cms.exe',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    zIndex: 1,
    x: DESKTOP_ICON_GUTTER + 60,
    y: 70,
    width: 850,
    height: 560,
  },
]

const WindowContext = createContext<WindowContextType | undefined>(undefined)

function getWindowPath(id: WindowId, isMobile: boolean): string {
  if (id === 'home' && isMobile) return '/home'
  return WINDOW_TO_PATH[id] || '/'
}

export function WindowProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isMobileRef = useRef(isMobile)
  isMobileRef.current = isMobile

  const [windows, setWindows] = useState<WindowInstance[]>(() => {
    const mobileInitial =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(max-width: 767px), (max-height: 500px) and (pointer: coarse)').matches
    if (mobileInitial) {
      return DEFAULT_WINDOWS.map(w => ({ ...w, isOpen: false }))
    }
    return DEFAULT_WINDOWS
  })
  const [activeWindowId, setActiveWindowId] = useState<WindowId | null>(() => {
    const mobileInitial =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(max-width: 767px), (max-height: 500px) and (pointer: coarse)').matches
    return mobileInitial ? null : 'home'
  })
  const maxZIndexRef = useRef(2)

  const isInternalNavigationRef = useRef(false)
  const lastClickOriginRef = useRef<{ x: number; y: number } | null>(null)

  // Global capture-phase click listener to track exact click coordinates for window spawn origins
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      lastClickOriginRef.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('click', handleGlobalClick, true)
    return () => window.removeEventListener('click', handleGlobalClick, true)
  }, [])

  // Sync open window state with current route pathname (direct link, back/forward)
  useEffect(() => {
    if (isInternalNavigationRef.current) {
      isInternalNavigationRef.current = false
      return
    }

    // On mobile, '/' is the launcher (no app open)
    if (isMobileRef.current && location.pathname === '/') {
      setActiveWindowId(null)
      document.title = WINDOW_TITLES.home
      setWindows(prev => prev.map(w => (w.isOpen ? { ...w, isMinimized: true } : w)))
      return
    }

    const targetId = PATH_TO_WINDOW[location.pathname] || 'home'

    if (WINDOW_TITLES[targetId]) {
      document.title = WINDOW_TITLES[targetId]
    }

    const nextZ = ++maxZIndexRef.current
    setActiveWindowId(targetId)

    setWindows(prev =>
      prev.map(w => (w.id === targetId ? { ...w, isOpen: true, isMinimized: false, zIndex: nextZ } : w))
    )
  }, [location.pathname])

  // Helper to focus a window and navigate to its route
  const focusAndNavigate = (id: WindowId) => {
    const targetPath = getWindowPath(id, isMobileRef.current)
    if (WINDOW_TITLES[id]) {
      document.title = WINDOW_TITLES[id]
    }

    const nextZ = ++maxZIndexRef.current
    setActiveWindowId(id)

    const currentOrigin = lastClickOriginRef.current ? { ...lastClickOriginRef.current } : undefined

    setWindows(prev =>
      prev.map(w =>
        w.id === id
          ? { ...w, isOpen: true, isMinimized: false, zIndex: nextZ, spawnOrigin: currentOrigin || w.spawnOrigin }
          : w
      )
    )

    if (location.pathname !== targetPath) {
      isInternalNavigationRef.current = true
      navigate(targetPath)
    }
  }

  const openWindow = (id: WindowId) => {
    soundService.playWindowOpen()
    focusAndNavigate(id)
  }

  const focusWindow = (id: WindowId) => {
    const target = windows.find(w => w.id === id)
    if (!target || !target.isOpen) return
    focusAndNavigate(id)
  }

  const closeWindow = (id: WindowId) => {
    soundService.playWindowClose()
    const updated = windows.map(w => (w.id === id ? { ...w, isOpen: false, isMinimized: false } : w))
    setWindows(updated)

    const remainingOpen = updated.filter(w => w.isOpen && !w.isMinimized)
    if (remainingOpen.length === 0) {
      setActiveWindowId(null)
      document.title = WINDOW_TITLES.home
      if (location.pathname !== '/') {
        isInternalNavigationRef.current = true
        navigate('/', { replace: isMobileRef.current })
      }
      return
    }

    const highest = remainingOpen.reduce((max, w) => (w.zIndex > max.zIndex ? w : max), remainingOpen[0])
    setActiveWindowId(highest.id)
    if (WINDOW_TITLES[highest.id]) document.title = WINDOW_TITLES[highest.id]

    const targetPath = getWindowPath(highest.id, isMobileRef.current)
    if (location.pathname !== targetPath) {
      isInternalNavigationRef.current = true
      navigate(targetPath, { replace: isMobileRef.current })
    }
  }

  const minimizeWindow = (id: WindowId) => {
    soundService.playWindowClose()
    const updated = windows.map(w => (w.id === id ? { ...w, isMinimized: true } : w))
    setWindows(updated)

    const openWins = updated.filter(w => w.isOpen && !w.isMinimized)
    if (openWins.length > 0) {
      const highest = openWins.reduce((max, w) => (w.zIndex > max.zIndex ? w : max), openWins[0])
      setActiveWindowId(highest.id)
      if (WINDOW_TITLES[highest.id]) document.title = WINDOW_TITLES[highest.id]

      const targetPath = getWindowPath(highest.id, isMobileRef.current)
      if (location.pathname !== targetPath) {
        isInternalNavigationRef.current = true
        navigate(targetPath, { replace: isMobileRef.current })
      }
    } else {
      setActiveWindowId(null)
      document.title = WINDOW_TITLES.home
      if (location.pathname !== '/') {
        isInternalNavigationRef.current = true
        navigate('/', { replace: isMobileRef.current })
      }
    }
  }

  const goHome = () => {
    setWindows(prev => prev.map(w => (w.isOpen ? { ...w, isMinimized: true } : w)))
    setActiveWindowId(null)
    document.title = WINDOW_TITLES.home
    if (location.pathname !== '/') {
      isInternalNavigationRef.current = true
      navigate('/', { replace: false })
    }
  }

  const closeAllWindows = () => {
    soundService.playWindowClose()
    setWindows(prev => prev.map(w => ({ ...w, isOpen: false, isMinimized: false })))
    setActiveWindowId(null)
    document.title = WINDOW_TITLES.home
    if (location.pathname !== '/') {
      isInternalNavigationRef.current = true
      navigate('/', { replace: true })
    }
  }

  const maximizeWindow = (id: WindowId) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, isMaximized: !w.isMaximized } : w)))
  }

  const updateWindowPosition = (id: WindowId, x: number, y: number) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, x, y } : w)))
  }

  const updateWindowSize = (id: WindowId, width: number, height: number) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, width, height } : w)))
  }

  return (
    <WindowContext.Provider
      value={{
        windows,
        activeWindowId,
        openWindow,
        closeWindow,
        minimizeWindow,
        maximizeWindow,
        focusWindow,
        goHome,
        closeAllWindows,
        updateWindowPosition,
        updateWindowSize,
      }}
    >
      {children}
    </WindowContext.Provider>
  )
}

export function useWindowManager() {
  const context = useContext(WindowContext)
  if (!context) {
    throw new Error('useWindowManager must be used within a WindowProvider')
  }
  return context
}
