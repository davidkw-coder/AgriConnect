import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Grid2X2, PackageSearch, Bookmark, ClipboardList, MessageSquare, SlidersHorizontal, BookOpen, X } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'

const items = [
  { to: '/buyer/dashboard', label: 'Overview', icon: Grid2X2 },
  { to: '/products', label: 'Browse products', icon: PackageSearch },
  { to: '/buyer/saved-products', label: 'Saved products', icon: Bookmark },
  { to: '/buyer/inquiries', label: 'My inquiries', icon: ClipboardList },
  { to: '/buyer/messages', label: 'Messages', icon: MessageSquare },
  { to: '/buyer/settings', label: 'Account settings', icon: SlidersHorizontal },
  { to: '/pages', label: 'All pages', icon: BookOpen },
]

export default function BuyerSidebar() {
  const [supportOpen, setSupportOpen] = useState(false)
  const { t } = useLanguage()
  return (
    <>
      <aside className="buyer-sidebar">
        <NavLink to="/buyer/dashboard" className="buyer-brand"><img src="/logos/AgriConnect-Rwanda.png" alt="AgriConnect Rwanda" /></NavLink>
        <div className="workspace-label">{t('YOUR WORKSPACE')}</div>
        <nav className="buyer-nav" aria-label={t('Buyer workspace')}>
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} title={t(label)} aria-label={t(label)} className={({ isActive }) => `buyer-nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={15} strokeWidth={1.8} /><span>{t(label)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="buyer-sidebar-bottom">
          <div className="support-card"><strong>{t('Here to help you grow.')}</strong><span>{t('Visit our help centre')}</span><button onClick={() => setSupportOpen(true)}>{t('Get support')} <span>→</span></button></div>
        </div>
      </aside>
      {supportOpen && (
        <div className="buyer-modal-backdrop" role="presentation" onMouseDown={() => setSupportOpen(false)}>
          <div className="buyer-modal" role="dialog" aria-modal="true" onMouseDown={event => event.stopPropagation()}>
            <button className="modal-x" onClick={() => setSupportOpen(false)} aria-label="Close"><X size={18} /></button>
            <h2>{t('How can we help?')}</h2><p>{t('Describe your issue and our support team will help you continue.')}</p>
            <textarea aria-label={t('Support message')} placeholder={t('Tell us what you need help with...')} />
            <button className="buyer-primary" onClick={() => setSupportOpen(false)}>{t('Send support request')}</button>
          </div>
        </div>
      )}
    </>
  )
}
