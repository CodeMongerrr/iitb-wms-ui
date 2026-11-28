import { lazy, Suspense, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import CookieNotice from './components/CookieNotice'
import DisplayMenu from './components/DisplayMenu'
import { ChartIcon, FloorMark, LogoutIcon, MapIcon, ShuttleIcon, UsersIcon } from './components/Icons'
import { can } from './permissions'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import NotFoundPage from './pages/NotFoundPage'
import ShuttlePage from './pages/ShuttlePage'
import UsersPage from './pages/UsersPage'
import { usePrefs, useResolvedTheme } from './prefs'
import { isAppHost } from './site'
import type { Role } from './types'

// The landing page is only for visitors, so the console does not download its code.
const LandingPage = lazy(() => import('./pages/LandingPage'))

function RailLink({ to, label, icon, end }: { to: string; label: string; icon: ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `rail-link${isActive ? ' active' : ''}`}>
      {icon}
      <span className="tip">{label}</span>
    </NavLink>
  )
}

function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const { density } = usePrefs()
  const theme = useResolvedTheme()
  return (
    <div className="shell" data-theme={theme} data-density={density}>
      <aside className="rail">
        <Link to="/" className="mark" aria-label="Shuttle WMS home"><FloorMark /></Link>
        <nav aria-label="Main">
          <RailLink to="/app" end label="Map" icon={<MapIcon />} />
          <RailLink to="/app/shuttle" label="Shuttle" icon={<ShuttleIcon />} />
          {can.audit(user?.role) && <RailLink to="/app/dashboard" label="Dashboard" icon={<ChartIcon />} />}
          {can.manageUsers(user?.role) && <RailLink to="/app/users" label="Users" icon={<UsersIcon />} />}
        </nav>
        <div className="spacer" />
        <button className="logout" onClick={logout} aria-label="Log out" title="Log out"><LogoutIcon /></button>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <Link to="/app" className="product">Shuttle WMS</Link>
          <span className="scope">Floor A1 to E5 · shuttle SH-01</span>
          <div className="who">
            <DisplayMenu />
            <span className="avatar" aria-hidden="true">{user?.username.slice(0, 2).toUpperCase()}</span>
            <span data-testid="current-user">
              {user?.username} <span className="pill">{user?.role}</span>
            </span>
            <button className="link" onClick={logout}>Log out</button>
          </div>
        </header>
        <main>{children}</main>
      </div>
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
    <>
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <Routes>
          {/* On the app. subdomain the root opens the console; elsewhere it is the landing page. */}
          <Route path="/" element={isAppHost() ? <Navigate to="/app" replace /> : <LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/app" element={<Protected><MapPage /></Protected>} />
          <Route path="/app/shuttle" element={<Protected><ShuttlePage /></Protected>} />
          <Route path="/app/dashboard" element={<Protected allow={can.audit}><DashboardPage /></Protected>} />
          <Route path="/app/users" element={<Protected allow={can.manageUsers}><UsersPage /></Protected>} />
          {/* Old console paths from before the landing page existed. */}
          <Route path="/shuttle" element={<Navigate to="/app/shuttle" replace />} />
          <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
          <Route path="/users" element={<Navigate to="/app/users" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <CookieNotice />
    </>
  )
}
