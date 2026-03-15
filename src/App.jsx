import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import SquadPage from './pages/SquadPage'
import MatchesListPage from './pages/MatchesListPage'
import MatchCreationPage from './pages/MatchCreationPage'
import MatchViewPage from './pages/MatchViewPage'
import Playing11Page from './pages/Playing11Page'
import EnterStatsPage from './pages/EnterStatsPage'
import DashboardsPage from './pages/DashboardsPage'
import PlayerStatsPage from './pages/PlayerStatsPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="squad" element={<SquadPage />} />
          <Route path="matches" element={<MatchesListPage />} />
          <Route path="matches/new" element={<MatchCreationPage />} />
          <Route path="matches/:matchId" element={<MatchViewPage />} />
          <Route path="matches/:matchId/playing11" element={<Playing11Page />} />
          <Route path="matches/:matchId/stats" element={<EnterStatsPage />} />
          <Route path="dashboards" element={<DashboardsPage />} />
          <Route path="players/:playerId" element={<PlayerStatsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
