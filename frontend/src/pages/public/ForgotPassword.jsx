import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function ForgotPassword() {
  const { t } = useLanguage();
  return <AuthLayout><div className="auth-form-wrap recovery-wrap">
    <Link className="back-link" to="/login"><ArrowLeft size={14}/> {t('Back to sign in')}</Link>
    <h1>{t('Forgot your password?')}</h1>
    <p className="auth-intro">{t('Password recovery is not configured yet.')}</p>
    <div className="recovery-success">
      <strong>{t('Ask an administrator for a password reset.')}</strong>
      <p>{t('No reset email was sent. Password recovery will be available after an email provider is configured.')}</p>
    </div>
    <div className="auth-tip recovery-help">
      <strong>{t("Can't access your email?")}</strong>
      <span>{t('Our team can help you recover your account.')}</span>
      <a href="#support">{t('Contact support')} <b>→</b></a>
    </div>
  </div></AuthLayout>;
}
