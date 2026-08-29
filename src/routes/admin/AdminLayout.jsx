import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../lib/auth.jsx'

const navItem = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`

export default function AdminLayout() {
  const { profile, logout } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-gray-900">Sports Admin</span>
            <nav className="flex gap-1">
              <NavLink to="/admin" end className={navItem}>
                Seasons
              </NavLink>
              <NavLink to="/admin/sports" className={navItem}>
                Sports
              </NavLink>
              <NavLink to="/admin/users" className={navItem}>
                Users
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>{profile?.username}</span>
            <button onClick={logout} className="text-indigo-600 hover:underline">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
