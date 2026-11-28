import type { ReactNode } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import { can } from './permissions'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import ShuttlePage from './pages/ShuttlePage'
import UsersPage from './pages/UsersPage'
import type { Role } from './types'

function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">Warehouse</span>
        <nav aria-label="Main">
          <NavLink to="/" end>Map</NavLink>
          <NavLink to="/shuttle">Shuttle</NavLink>
          {can.audit(user?.role) && <NavLink to="/dashboard">Dashboard</NavLink>}
          {can.manageUsers(user?.role) && <NavLink to="/users">Users</NavLink>}
        </nav>
        <div className="who">
          <span data-testid="current-user">
            {user?.username} <span className="role">{user?.role}</span>
          </span>
          <button className="link" onClick={logout}>Log out</button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  )
}

/** Hides pages the role cannot use. The API rejects those calls anyway; this is for clarity. */
function Protected({ allow, children }: { allow?: (role?: Role) => boolean; children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (allow && !allow(user.role)) {
    return (
      <Layout>
        <p className="notice error" role="alert">Your role ({user.role}) cannot open this page.</p>
      </Layout>
    )
  }
  return <Layout>{children}</Layout>
}

export default function App() {
  const { ready } = useAuth()
  if (!ready) return <p className="loading">Loading…</p>
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Protected><MapPage /></Protected>} />
      <Route path="/shuttle" element={<Protected><ShuttlePage /></Protected>} />
      <Route path="/dashboard" element={<Protected allow={can.audit}><DashboardPage /></Protected>} />
      <Route path="/users" element={<Protected allow={can.manageUsers}><UsersPage /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
