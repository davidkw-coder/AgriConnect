import { NavLink } from 'react-router-dom'
import { Boxes, Flag, Grid2X2, LogOut, Settings2, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../../auth/useAuth'
import { useLanguage } from '../../i18n/LanguageProvider'

const primaryLinks = [
  { to:'/admin/dashboard', label:'Overview', icon:Grid2X2, end:true },
  { to:'/admin/users', label:'Users', icon:Users },
  { to:'/admin/farmer-verification', label:'Verification', icon:ShieldCheck },
  { to:'/admin/product-moderation', label:'Products', icon:Boxes },
]
const secondaryLinks = [
  { to:'/admin/categories', label:'Categories', icon:Boxes },
  { to:'/admin/reports-safety', label:'Reports & safety', icon:Flag },
  { to:'/admin/settings', label:'Settings', icon:Settings2 },
]

export default function AdminSidebar() {
  const { logout } = useAuth()
  const { t } = useLanguage()

  const signOut = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Administrator sign-out failed:', error)
      window.alert('You are signed out on this device, but the server could not confirm sign-out.')
    } finally {
      window.location.replace('/')
    }
  }

  return (
    <aside className="admin-sidebar">
      <NavLink to="/admin/dashboard" className="admin-brand"><img src="/logos/AgriConnect-Rwanda.png" alt="AgriConnect Rwanda"/></NavLink>
      <span className="admin-nav-label">{t('WORKSPACE')}</span>
      <nav className="admin-nav" aria-label="Administration workspace">
        {primaryLinks.map(({ to, label, icon: Icon, end }) => <NavLink end={end} key={label} to={to} title={t(label)} aria-label={t(label)} className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}><Icon size={15}/><span>{t(label)}</span></NavLink>)}
        {secondaryLinks.map(({ to, label, icon: Icon }) => <NavLink key={label} to={to} title={t(label)} aria-label={t(label)} className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}><Icon size={15}/><span>{t(label)}</span></NavLink>)}
      </nav>
      <div className="admin-sidebar-footer">
        <span className="admin-sidebar-team">{t('AgriConnect team')}</span>
        <button type="button" className="admin-signout-button" onClick={() => void signOut()} title={t('Sign out')} aria-label={t('Sign out')}><LogOut size={15}/><span>{t('Sign out')}</span></button>
      </div>
    </aside>
  )
}
