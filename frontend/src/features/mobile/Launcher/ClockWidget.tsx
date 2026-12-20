import { useState, useEffect } from 'react'
import { HERO_STATUS } from '../../../shared/utils/constants'

export default function ClockWidget() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(t)
  }, [])

  const timeStr = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 6,
        paddingTop: 18,
        paddingBottom: 14,
      }}
    >
      <div
        style={{
          fontFamily: 'var(--font-pixel)',
          fontSize: 'clamp(48px, 15vw, 68px)',
          fontWeight: 700,
          lineHeight: 0.95,
          letterSpacing: '0.02em',
          color: 'var(--text-primary)',
        }}
      >
        {timeStr}
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          justifyContent: 'center',
          fontFamily: 'var(--font-body)',
          fontSize: 13,
          fontWeight: 500,
          color: 'var(--text-secondary)',
        }}
      >
        <span>{dateStr}</span>
        <span aria-hidden="true" style={{ opacity: 0.45 }}>·</span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '2px 9px',
            borderRadius: 999,
            fontSize: 11.5,
            background: 'var(--bg-dock)',
            border: '1px solid var(--border-light)',
            color: 'var(--text-primary)',
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--mint)',
              flexShrink: 0,
            }}
          />
          {HERO_STATUS.status} · {HERO_STATUS.location}
        </span>
      </div>
    </div>
  )
}
