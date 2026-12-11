import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { DashboardPage } from './pages/Dashboard'
import { LogsPage } from './pages/Logs'
import { LogEditPage } from './pages/LogEdit'
import { MatchesPage } from './pages/Matches'
import { TacticEditPage } from './pages/TacticEdit'
import { MindsetPage } from './pages/Mindset'
import { AnalyticsPage } from './pages/Analytics'
import { SettingsPage } from './pages/Settings'
import { NotFoundPage } from './pages/NotFound'

export default function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/training" element={<LogsPage fixedKind="training" />} />
        <Route path="/training/new" element={<LogEditPage fixedKind="training" />} />
        <Route path="/training/:id" element={<LogEditPage fixedKind="training" />} />
        <Route path="/matches" element={<MatchesPage />} />
        <Route path="/matches/new" element={<LogEditPage fixedKind="match" />} />
        <Route path="/matches/:id" element={<LogEditPage fixedKind="match" />} />
        <Route path="/logs" element={<Navigate to="/training" replace />} />
        <Route path="/logs/new" element={<LogEditPage />} />
        <Route path="/logs/:id" element={<LogEditPage />} />
        <Route path="/tactics" element={<Navigate to="/matches?tab=tactics" replace />} />
        <Route path="/tactics/new" element={<TacticEditPage />} />
        <Route path="/tactics/:id" element={<TacticEditPage />} />
        <Route path="/mindset" element={<MindsetPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppLayout>
  )
}
