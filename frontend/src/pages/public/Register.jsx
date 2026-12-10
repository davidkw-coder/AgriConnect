import { Link } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function Register() {
  const { t } = useLanguage();
  return <AuthLayout><div className="auth-form-wrap register-wrap"><h1>{t('Grow with AgriConnect.')}</h1><p className="auth-intro">{t('Accounts are provisioned by an AgriConnect administrator.')}</p><div className="auth-tip"><strong>{t('Want to join as a farmer or buyer?')}</strong><span>{t('Contact your AgriConnect administrator to request an account. They will provide your sign-in details securely.')}</span></div><p className="auth-switch">{t('Already have an account?')} <Link to="/login">{t('Sign in')}</Link></p></div></AuthLayout>;
}
