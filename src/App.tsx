import { Routes, Route, Navigate } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { useAuth } from './contexts/AuthContext'
import { AppLayout } from './components/layout/AppLayout'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import LogoutPage from './pages/LogoutPage'
import OverviewDashboard from './pages/OverviewDashboard'
import VillageDevelopment from './pages/VillageDevelopment'
import VillageComparison from './pages/VillageComparison'
import CitizenReporting from './pages/CitizenReporting'
import IssueManagement from './pages/IssueManagement'
import CommunityMap from './pages/CommunityMap'
import InterventionLab from './pages/InterventionLab'
import FAQPage from './pages/FAQPage'
import ReportsInsights from './pages/ReportsInsights'
import DataManagement from './pages/DataManagement'
import SettingsPage from './pages/SettingsPage'
import SurveyEntry from './pages/SurveyEntry'

// Guard: redirect to login if not authenticated
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen bg-ivory-cream flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-forest-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500">Loading VillagePulse…</p>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/logout" element={<LogoutPage />} />
      <Route path="/report" element={<CitizenReporting />} />

      {/* Protected — admin shell */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<OverviewDashboard />} />
        <Route path="/development" element={<VillageDevelopment />} />
        <Route path="/comparison" element={<VillageComparison />} />
        <Route path="/issues" element={<IssueManagement />} />
        <Route path="/map" element={<CommunityMap />} />
        <Route path="/intervention" element={<InterventionLab />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="/reports" element={<ReportsInsights />} />
        <Route path="/data" element={<DataManagement />} />
        <Route path="/surveys/new" element={<SurveyEntry />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </MotionConfig>
  )
}
