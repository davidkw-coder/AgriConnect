import { useState } from 'react'
import { Bell, ChevronDown, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import LanguageSwitcher from './LanguageSwitcher'
import { useLanguage } from '../../i18n/LanguageProvider'

export default function FarmerHeader() {
  const [open, setOpen] = useState<'language' | 'help' | 'notifications' | 'profile' | null>(null)
  const { t } = useLanguage()
  return <header className="farmer-header">
    <span className="farmer-workspace-name">{t('Farmer workspace')}</span>
    <label className="farmer-search"><Search size={12}/><input aria-label={t('Search farmer workspace')} placeholder={t('Search anything...')}/></label>
    <div className="farmer-header-actions">
      <LanguageSwitcher triggerClassName="farmer-language-trigger"/>
      <button onClick={() => setOpen(open === 'help' ? null : 'help')}>{t('Help')}</button>
      <button onClick={() => setOpen(open === 'notifications' ? null : 'notifications')}>{t('Notifications')} <ChevronDown size={10}/></button>
      <button className="farmer-user-menu" onClick={() => setOpen(open === 'profile' ? null : 'profile')}>Marie U. <ChevronDown size={10}/></button>
    </div>
    {open === 'help' && <div className="farmer-popover help"><strong>{t('Farmer help')}</strong><p>{t('Visit the support card in your workspace for assistance with products and inquiries.')}</p></div>}
    {open === 'notifications' && <div className="farmer-popover notifications"><strong><Bell size={13}/> {t('Notifications')}</strong><p>{t('You have 2 new buyer inquiries waiting for a response.')}</p></div>}
    {open === 'profile' && <div className="farmer-popover profile"><Link to="/farmer/profile">{t('Farm profile')}</Link><Link to="/buyer/settings">{t('Account settings')}</Link></div>}
  </header>
}
