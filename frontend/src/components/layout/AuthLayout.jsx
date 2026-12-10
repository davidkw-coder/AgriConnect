import { Link } from 'react-router-dom';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function AuthLayout({ children }) {
  const { t } = useLanguage();
  return (
    <div className="auth-page">
      <aside className="auth-visual">
        <div className="auth-overlay">
          <small>{t('ROOTED IN RWANDA')}</small>
          <h2>{t('Good things grow')}<br />{t('when we connect.')}</h2>
          <p>{t('Join a community of farmers and buyers building a stronger local food system.')}</p>
          <span>{t('Fresh connections. Fair opportunities.')}</span>
        </div>
      </aside>
      <section className="auth-content">
        <LanguageSwitcher className="auth-language-switcher" triggerClassName="auth-language-trigger" />
        <div className="auth-panel">
          <Link to="/" className="auth-brand" aria-label="AgriConnect Rwanda">
            <img src="/logos/AgriConnect-Rwanda.png" alt="AgriConnect Rwanda" />
          </Link>
          {children}
        </div>
        <footer className="auth-footer">
          <span>© 2026 AgriConnect Rwanda</span>
          <div><a href="#privacy">{t('Privacy')}</a><a href="#terms">{t('Terms')}</a><a href="#help">{t('Get help')}</a></div>
        </footer>
      </section>
    </div>
  );
}
