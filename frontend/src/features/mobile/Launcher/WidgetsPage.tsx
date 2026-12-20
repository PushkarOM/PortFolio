import type { RefObject } from 'react'
import {
  NowBuilding,
  GitHubStats,
  CurrentlyLearning,
  ChaiCounter,
  Neofetch,
} from '../../desktop/components/SideWidgets'

interface Props {
  scrollRef?: RefObject<HTMLDivElement | null>
}

export default function WidgetsPage({ scrollRef }: Props) {
  return (
    <div
      ref={scrollRef}
      className="mobile-scroll mobile-widgets-fade"
      style={{
        width: '100%',
        height: '100%',
        padding: '14px clamp(12px, 4vw, 20px) 84px clamp(12px, 4vw, 20px)',
        overscrollBehavior: 'contain',
        touchAction: 'pan-y',
      }}
    >
      <div
        className="mobile-widgets-grid"
        style={{
          width: '100%',
          maxWidth: 880,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: 'clamp(10px, 3vw, 14px)',
          alignContent: 'start',
          alignItems: 'start',
        }}
      >
        <NowBuilding />
        <GitHubStats />
        <CurrentlyLearning />
        <ChaiCounter />
        <Neofetch />
      </div>
    </div>
  )
}
