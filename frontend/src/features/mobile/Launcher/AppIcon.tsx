import { ExternalLink } from 'lucide-react'
import type { MobileAppDef } from '../apps'
import { haptics } from '../haptics'
import { soundService } from '../../../shared/services/soundService'

interface Props {
  app: MobileAppDef
  showLabel?: boolean
  size?: number
  onLaunch: (app: MobileAppDef, origin: { x: number; y: number }) => void
}

export default function AppIcon({
  app,
  showLabel = true,
  size = 56,
  onLaunch,
}: Props) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    soundService.playClick()
    haptics.tick()
    const rect = e.currentTarget.getBoundingClientRect()
    const origin = {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    }
    onLaunch(app, origin)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={app.href ? `${app.label} (opens in new tab)` : app.label}
      style={{
        background: 'none',
        border: 'none',
        padding: 4,
        minWidth: 48,
        minHeight: 48,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 6,
        cursor: 'pointer',
        touchAction: 'manipulation',
      }}
    >
      <div
        data-app-tile={app.id}
        style={{
          position: 'relative',
          width: size,
          height: size,
          borderRadius: 16,
          background: app.bg,
          color: app.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid rgba(255,255,255,0.16)',
          boxShadow: '0 4px 14px rgba(0,0,0,0.16)',
          transition: 'transform 0.14s ease, background-color 0.3s ease',
        }}
      >
        {app.icon}
        {app.href && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: -3,
              right: -3,
              width: 17,
              height: 17,
              borderRadius: '50%',
              background: 'var(--bg-window)',
              border: '1px solid var(--border-window)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ExternalLink size={9} strokeWidth={2.4} />
          </span>
        )}
      </div>
      {showLabel && (
        <span
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 11.5,
            fontWeight: 500,
            lineHeight: 1.2,
            color: 'var(--text-primary)',
            whiteSpace: 'nowrap',
            textAlign: 'center',
          }}
        >
          {app.label}
        </span>
      )}
    </button>
  )
}
