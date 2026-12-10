import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { UserRole } from './auth-context'
import { useAuth } from './useAuth'

const landingPage: Record<UserRole, string> = {
  ADMIN: '/admin/dashboard',
  BUYER: '/buyer/dashboard',
  FARMER: '/farmer/dashboard',
}

export default function RequireRole({ role }: { role: UserRole }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <div className="admin-loading">Checking your session...</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }
  if (user.role !== role) return <Navigate to={landingPage[user.role]} replace />
  return <Outlet />
}
