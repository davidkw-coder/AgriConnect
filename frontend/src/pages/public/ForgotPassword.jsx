import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function ForgotPassword() {
  const { t } = useLanguage();
  const [email,setEmail]=useState('');
  const [error,setError]=useState('');
  const [sent,setSent]=useState(false);
  const submit=e=>{e.preventDefault();if(!email||!email.includes('@')){setError(t('Please enter a valid email address.'));return}setError('');setSent(true)};
  return <AuthLayout><div className="auth-form-wrap recovery-wrap"><Link className="back-link" to="/login"><ArrowLeft size={14}/> {t('Back to sign in')}</Link><h1>{t('Forgot your password?')}</h1><p className="auth-intro">{t("No worries. We'll send you a secure link to get you back to growing.")}</p>{sent?<div className="recovery-success"><strong>{t('Recovery request simulated')}</strong><p>{t('This is a frontend demo. No real email was sent.')}</p></div>:<form className="auth-form" onSubmit={submit}><label>{t('Email address')}<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>{error&&<p className="auth-error">{error}</p>}<button className="auth-submit" type="submit">{t('Send reset link')} <span>→</span></button></form>}<small className="recovery-note">{t('The link will expire in 30 minutes.')}</small><div className="auth-tip recovery-help"><strong>{t("Can't access your email?")}</strong><span>{t('Our team can help you recover your account.')}</span><a href="#support">{t('Contact support')} <b>→</b></a></div></div></AuthLayout>;
}
