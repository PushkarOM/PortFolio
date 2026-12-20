import { useState, useEffect } from 'react'
import { MOBILE_APPS, type MobileAppDef } from '../apps'
import AppIcon from './AppIcon'

interface Props {
  onLaunch: (app: MobileAppDef, origin: { x: number; y: number }) => void
}

export default function AppGrid({ onLaunch }: Props) {
  const [cols, setCols] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 360 ? 3 : 4
  )

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 359px)')
    const onChange = (e: MediaQueryListEvent) => setCols(e.matches ? 3 : 4)
    setCols(mql.matches ? 3 : 4)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        columnGap: 6,
        rowGap: 14,
        padding: '8px 2px',
        justifyItems: 'center',
      }}
    >
      {MOBILE_APPS.map(app => (
        <AppIcon key={app.id} app={app} onLaunch={onLaunch} />
      ))}
    </div>
  )
}
