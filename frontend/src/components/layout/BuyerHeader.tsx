import { useState } from 'react'
import { Search, ChevronDown } from 'lucide-react'
import LanguageSwitcher from './LanguageSwitcher'
import { useLanguage } from '../../i18n/LanguageProvider'

export default function BuyerHeader() {
  const [menu, setMenu] = useState<'notifications' | 'profile' | null>(null)
  const { t } = useLanguage()
  return (
    <header className="buyer-header">
      <div className="buyer-header-left">{t('Buyer workspace')}</div>
      <label className="buyer-search"><Search size={14} /><input aria-label={t('Search')} placeholder={t('Search anything...')} /></label>
      <div className="buyer-header-actions">
        <LanguageSwitcher triggerClassName="header-menu-trigger"/>
        <button className="header-link">{t('Help')}</button>
        <button className="header-menu-trigger notification-trigger" aria-label={t('Notifications')} onClick={() => setMenu(menu === 'notifications' ? null : 'notifications')}><span>{t('Notifications')}</span><ChevronDown size={12} /></button>
        <button className="buyer-profile" onClick={() => setMenu(menu === 'profile' ? null : 'profile')}>Jean M. <ChevronDown size={12} /></button>
      </div>
      {menu === 'notifications' && <div className="header-popover notifications-popover"><strong>{t('Notifications')}</strong><p>{t('Your tomatoes inquiry has a new response.')}</p></div>}
      {menu === 'profile' && <div className="header-popover profile-popover"><button>{t('View account')}</button><button>{t('Sign out')}</button></div>}
    </header>
  )
}
