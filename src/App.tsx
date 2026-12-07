import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { DashboardPage } from './pages/Dashboard'
import { LogsPage } from './pages/Logs'
import { LogEditPage } from './pages/LogEdit'
import { TacticsPage } from './pages/Tactics'
import { TacticEditPage } from './pages/TacticEdit'
import { MindsetPage } from './pages/Mindset'
import { SettingsPage } from './pages/Settings'
import { NotFoundPage } from './pages/NotFound'
import { QuickLogPage } from './pages/QuickLog'
import { GrowthPage } from './pages/Growth'
import { ComparePage } from './pages/Compare'
import { CoachPage } from './pages/Coach'
import { PrepPage } from './pages/Prep'

export default function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/quick" element={<QuickLogPage />} />
        <Route path="/growth" element={<GrowthPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/prep" element={<PrepPage />} />
        <Route path="/coach" element={<CoachPage />} />
        <Route path="/logs" element={<LogsPage />} />
        <Route path="/logs/new" element={<LogEditPage />} />
        <Route path="/logs/:id" element={<LogEditPage />} />
        <Route path="/tactics" element={<TacticsPage />} />
        <Route path="/tactics/new" element={<TacticEditPage />} />
        <Route path="/tactics/:id" element={<TacticEditPage />} />
        <Route path="/mindset" element={<MindsetPage />} />
        <Route path="/analytics" element={<Navigate to="/growth" replace />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppLayout>
  )
}
