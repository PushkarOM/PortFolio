import {
  NowBuilding,
  GitHubStats,
  CurrentlyLearning,
  ChaiCounter,
  Neofetch,
} from '../../desktop/components/SideWidgets'

export default function WidgetsPage() {
  return (
    <div
      className="mobile-scroll"
      style={{
        width: '100%',
        height: '100%',
        padding: '12px 16px 24px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <NowBuilding />
      <GitHubStats />
      <CurrentlyLearning />
      <ChaiCounter />
      <Neofetch />
    </div>
  )
}
