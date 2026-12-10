import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import { useLanguage } from '../../i18n/LanguageProvider';
import LanguageSwitcher from './LanguageSwitcher';

export default function Header() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const dashboardPath = user?.role === 'ADMIN' ? '/admin/dashboard' : user?.role === 'FARMER' ? '/farmer/dashboard' : '/buyer/dashboard';
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="AgriConnect marketplace">
          <img className="brand-logo" src="/logos/AgriConnect-Rwanda.png" alt="AgriConnect Rwanda" />
        </Link>
        <button className="menu-button" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`main-nav ${open ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end onClick={() => setOpen(false)}>{t('Marketplace')}</NavLink>
          <NavLink to="/products" onClick={() => setOpen(false)}>{t('Find farmers')}</NavLink>
          <NavLink to="/products" onClick={() => setOpen(false)}>{t('How it works')}</NavLink>
          <NavLink to="/pages" onClick={() => setOpen(false)}>{t('All pages')}</NavLink>
        </nav>
        <div className="header-actions">
          <LanguageSwitcher className="public-language-switcher" triggerClassName="language-button" />
          {user ? <><Link className="login-button" to={dashboardPath}>{user.fullName}</Link><button className="join-button" onClick={() => void logout()}>{t('Sign out')}</button></> : <><Link className="login-button" to="/login">{t('Log In')}</Link><Link className="join-button" to="/register">{t('Join AgriConnect')}</Link></>}
        </div>
      </div>
    </header>
  );
}