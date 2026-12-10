import { useState } from 'react'
import { Bell, Search } from 'lucide-react'
import LanguageSwitcher from './LanguageSwitcher'
import { useLanguage } from '../../i18n/LanguageProvider'

export default function AdminHeader() {
  const [open, setOpen] = useState<'help' | 'notifications' | 'profile' | null>(null)
  const { t } = useLanguage()
  return (
    <header className="admin-header">
      <span className="admin-workspace-name">{t('Administration')}</span>
      <label className="admin-header-search"><Search size={12}/><input aria-label={t('Search administration')} placeholder={t('Search anything...')}/></label>
      <div className="admin-header-actions">
        <LanguageSwitcher triggerClassName="admin-language-trigger"/>
        <button type="button" onClick={() => setOpen(open === 'help' ? null : 'help')}>{t('Help')}</button>
        <button type="button" onClick={() => setOpen(open === 'notifications' ? null : 'notifications')}>{t('Notifications')} <span className="admin-notification-dot">•</span></button>
        <button type="button" className="admin-user-button" onClick={() => setOpen(open === 'profile' ? null : 'profile')}>{t('Admin')}</button>
      </div>
      {open === 'help' && <div className="admin-header-popover"><strong>{t('Administration help')}</strong><p>{t('Use the sidebar to review platform users, farmer applications, and product listings.')}</p></div>}
      {open === 'notifications' && <div className="admin-header-popover"><strong><Bell size={13}/> {t('Notifications')}</strong><p>{t('There are pending farmer applications and product listings awaiting review.')}</p></div>}
      {open === 'profile' && <div className="admin-header-popover"><strong>{t('Administrator')}</strong><p>{t('AgriConnect platform team')}</p></div>}
    </header>
  )
}
