import { Search } from 'lucide-react'
import { haptics } from '../haptics'
import { soundService } from '../../../shared/services/soundService'

interface Props {
  onOpen: () => void
}

export default function SearchPill({ onOpen }: Props) {
  return (
    <button
      type="button"
      onClick={() => {
        soundService.playClick()
        haptics.tick()
        onOpen()
      }}
      aria-label="Search PushkarOS apps and projects"
      style={{
        width: '100%',
        minHeight: 48,
        padding: '0 16px',
        borderRadius: 999,
        border: '1px solid var(--border-light)',
        background: 'var(--bg-dock)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        color: 'var(--text-secondary)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontFamily: 'var(--font-body)',
        fontSize: 14,
        cursor: 'pointer',
        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        touchAction: 'manipulation',
      }}
    >
      <Search size={17} strokeWidth={2} style={{ color: 'var(--blue-primary)', flexShrink: 0 }} />
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        Search PushkarOS
      </span>
    </button>
  )
}
