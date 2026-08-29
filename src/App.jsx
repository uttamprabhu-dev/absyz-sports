import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from './lib/auth.jsx'
import { isSupabaseConfigured } from './lib/supabaseClient'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Login from './routes/Login.jsx'
import PublicLeaderboard from './routes/PublicLeaderboard.jsx'
import AdminLayout from './routes/admin/AdminLayout.jsx'
import SportsPage from './routes/admin/SportsPage.jsx'
import SeasonsPage from './routes/admin/SeasonsPage.jsx'
import SeasonDetailPage from './routes/admin/SeasonDetailPage.jsx'
import TournamentPage from './routes/admin/TournamentPage.jsx'
import UsersPage from './routes/admin/UsersPage.jsx'
import RefereeLayout from './routes/referee/RefereeLayout.jsx'
import RefereeTournaments from './routes/referee/RefereeTournaments.jsx'
import RefereeTournamentPage from './routes/referee/RefereeTournamentPage.jsx'

const queryClient = new QueryClient()

function ConfigBanner() {
  return (
    <div className="bg-amber-100 text-amber-900 text-sm px-4 py-2 text-center border-b border-amber-300">
      Supabase is not configured. Copy .env.example to .env and set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
    </div>
  )
}

function HomeRedirect() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (!profile) return <Navigate to="/leaderboard" replace />
  return <Navigate to={profile.role === 'admin' ? '/admin' : '/referee'} replace />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {!isSupabaseConfigured && <ConfigBanner />}
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/leaderboard" element={<PublicLeaderboard />} />
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<SeasonsPage />} />
                <Route path="sports" element={<SportsPage />} />
                <Route path="seasons/:seasonId" element={<SeasonDetailPage />} />
                <Route path="tournaments/:tournamentId" element={<TournamentPage />} />
                <Route path="users" element={<UsersPage />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['referee']} />}>
              <Route path="/referee" element={<RefereeLayout />}>
                <Route index element={<RefereeTournaments />} />
                <Route path="tournaments/:tournamentId" element={<RefereeTournamentPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
