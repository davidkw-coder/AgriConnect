import { useState } from 'react';
import { Eye,EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import { useAuth } from '../../auth/useAuth';
import { getApiErrorMessage } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function SignIn() {
  const [show,setShow]=useState(false);
  const [remember,setRemember]=useState(false);
  const [error,setError]=useState('');
  const [submitting,setSubmitting]=useState(false);
  const { t } = useLanguage();
  const {login}=useAuth();
  const navigate=useNavigate();
  const location=useLocation();
  const locationState=location.state;
  const returnTo=locationState?.from?.pathname;
  const notice=locationState?.message;
  const submit=async e=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    const email=String(data.get('email')||'').trim();
    const password=String(data.get('password')||'');
    if(!email||!password){setError(t('Please enter your email and password.'));return}
    setError('');
    setSubmitting(true);
    try {
      const user=await login(email,password,remember);
      const dashboard=user.role==='ADMIN'?'/admin/dashboard':user.role==='FARMER'?'/farmer/dashboard':'/buyer/dashboard';
      navigate(user.mustChangePassword?'/change-password':returnTo||dashboard,{replace:true});
    } catch (requestError) {
      setError(t(getApiErrorMessage(requestError,'Unable to sign in. Please try again.')));
    } finally {
      setSubmitting(false);
    }
  };
  return <AuthLayout><div className="auth-form-wrap"><h1>{t('Welcome back.')}</h1><p className="auth-intro">{t('Sign in to your next fresh connection.')}</p>{notice&&<p className="auth-tip" role="status">{t(notice)}</p>}<form className="auth-form" onSubmit={submit}><label>{t('Email address')}<input name="email" type="email" autoComplete="username" placeholder="you@example.com" required/></label><label>{t('Password')}<div className="password-field"><input name="password" type={show?'text':'password'} autoComplete="current-password" placeholder={t('Enter your password')} required/><button type="button" onClick={()=>setShow(!show)} aria-label={show?t('Hide password'):t('Show password')}>{show?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></label><div className="auth-options"><label><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} /> {t('Keep me signed in')}</label><Link to="/forgot-password">{t('Forgot password?')}</Link></div>{error&&<p className="auth-error" role="alert">{error}</p>}<button className="auth-submit" type="submit" disabled={submitting}>{submitting?t('Signing in…'):t('Sign in')} <span>→</span></button></form><p className="auth-switch">{t('Need an account? Ask an AgriConnect administrator to create one.')}</p><div className="auth-tip"><strong>{t('Your farm. Your business. Your privacy.')}</strong><span>{t('We never share your contact details without permission.')}</span></div></div></AuthLayout>;
}
