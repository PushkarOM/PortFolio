import { haptics } from './haptics'
import { soundService } from '../../shared/services/soundService'

interface Props {
  onBack: () => void
  onHome: () => void
  onRecents: () => void
  transparent?: boolean
  recentsActive?: boolean
}

export default function NavBar({
  onBack,
  onHome,
  onRecents,
  transparent = false,
  recentsActive = false,
}: Props) {
  const btnStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 48,
    minHeight: 48,
    height: '100%',
    background: 'none',
    border: 'none',
    color: 'var(--text-topbar)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    opacity: 0.88,
    touchAction: 'manipulation',
  }

  return (
    <nav
      aria-label="System navigation"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 70,
        height: 'calc(48px + env(safe-area-inset-bottom))',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        background: transparent ? 'rgba(11, 18, 32, 0.25)' : 'var(--bg-topbar)',
        backdropFilter: transparent ? 'blur(8px)' : undefined,
        WebkitBackdropFilter: transparent ? 'blur(8px)' : undefined,
        borderTop: transparent ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(255,255,255,0.08)',
        transition: 'background-color 0.25s ease',
      }}
    >
      <button
        type="button"
        aria-label="Back"
        style={btnStyle}
        onClick={() => {
          soundService.playClick()
          haptics.tick()
          onBack()
        }}
      >
        <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
          <path d="M12.5 3L5 9L12.5 15V3Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      </button>

      <button
        type="button"
        aria-label="Home"
        style={btnStyle}
        onClick={() => {
          soundService.playClick()
          haptics.tick()
          onHome()
        }}
      >
        <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
          <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>

      <button
        type="button"
        aria-label="Recents"
        style={btnStyle}
        onClick={() => {
          soundService.playClick()
          haptics.tick()
          onRecents()
        }}
      >
        <svg width="15" height="15" viewBox="0 0 18 18" fill="none">
          <rect
            x="3.5"
            y="3.5"
            width="11"
            height="11"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="2"
            fill={recentsActive ? 'currentColor' : 'none'}
            fillOpacity={recentsActive ? 0.3 : 0}
          />
        </svg>
      </button>
    </nav>
  )
}
