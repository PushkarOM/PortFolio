import { useState, useEffect } from 'react'
import { MOBILE_APPS, type MobileAppDef } from '../apps'
import AppIcon from './AppIcon'

interface Props {
  compact?: boolean
  onLaunch: (app: MobileAppDef, origin: { x: number; y: number }) => void
}

export default function AppGrid({ compact = false, onLaunch }: Props) {
  const [cols, setCols] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 420 ? 3 : 3
  )

  useEffect(() => {
    const updateCols = () => {
      if (compact) {
        setCols(window.innerWidth >= 700 ? 4 : 3)
        return
      }
      // 9 apps: 3x3 fills cleanly with no orphan on phones (<420px and wider portrait phones)
      setCols(window.innerWidth < 420 ? 3 : 3)
    }
    updateCols()
    window.addEventListener('resize', updateCols)
    return () => window.removeEventListener('resize', updateCols)
  }, [compact])

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        columnGap: 6,
        rowGap: compact ? 8 : 14,
        padding: compact ? '4px 2px 12px 2px' : '8px 2px',
        justifyItems: 'center',
      }}
    >
      {MOBILE_APPS.map(app => (
        <AppIcon key={app.id} app={app} size={compact ? 48 : 56} onLaunch={onLaunch} />
      ))}
    </div>
  )
}
