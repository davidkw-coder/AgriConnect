import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { useLanguage } from '../../i18n/LanguageProvider'

type Tab = 'Personal Details' | 'Business Profile' | 'Notifications' | 'Security'

export default function AccountSettings() {
  const { t, language, setLanguage } = useLanguage()
  const { user, updateProfile, changePassword: changePasswordRequest } = useAuth()
  const navigate = useNavigate()
  const [tab,setTab] = useState<Tab>('Personal Details')
  const [saved,setSaved] = useState(false)
  const [passwordOpen,setPasswordOpen] = useState(false)
  const [privacyOpen,setPrivacyOpen] = useState(false)
  const [form,setForm] = useState({name:user?.fullName??'',email:user?.email??'',phone:user?.phone??'',language:language==='rw'?'Kinyarwanda':'English'})
  const [error,setError] = useState('')
  const [passwordError,setPasswordError] = useState('')
  const [passwords,setPasswords] = useState({current:'',next:'',confirm:''})
  const [passwordSubmitting,setPasswordSubmitting] = useState(false)
  const save = async () => {
    if(!form.name.trim()||!form.email.trim()||!form.phone.trim()){setError('Please complete all required fields.');return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)){setError('Enter a valid email address.');return}
    setError('')
    try {
      await updateProfile({fullName:form.name.trim(),email:form.email.trim(),phone:form.phone.trim()})
      setSaved(true)
      setTimeout(()=>setSaved(false),2200)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError,'Could not save your account details.'))
    }
  }
  const changePassword = async () => {
    setPasswordError('')
    setPasswordSubmitting(true)
    try {
      await changePasswordRequest(passwords.current,passwords.next,passwords.confirm)
      navigate('/login',{replace:true,state:{message:'Password changed successfully. Please sign in again.'}})
    } catch (requestError) {
      setPasswordError(getApiErrorMessage(requestError,'Could not change your password.'))
    } finally {
      setPasswordSubmitting(false)
    }
  }
  return (
    <div className="page-buyer"><div className="buyer-page-heading"><h1>{t('Account settings')}</h1><button className="buyer-primary" onClick={save}>{t('Save changes')}</button></div>
      {saved && <div className="save-toast"><Check size={14}/> {t('Changes saved successfully')}</div>}
      <div className="settings-tabs">{(['Personal Details','Business Profile','Notifications','Security'] as Tab[]).map(name=><button className={tab===name?'active':''} onClick={()=>setTab(name)} key={name}>{t(name)}</button>)}</div>
      {tab==='Personal Details' && <div className="settings-layout"><section className="buyer-card personal-card"><h2>{t('Personal information')}</h2><p>{t('Keep your contact details up to date')}</p>{error&&<div className="form-error" role="alert">{t(error)}</div>}<label className="settings-field full"><span>{t('Full name')}</span><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><div className="settings-two-col"><label className="settings-field"><span>{t('Email address')}</span><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label className="settings-field"><span>{t('Phone number')}</span><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label></div><label className="settings-field full"><span>{t('Preferred language')}</span><select value={language==='rw'?'Kinyarwanda':'English'} onChange={e=>{const next=e.target.value;setForm({...form,language:next});setLanguage(next==='Kinyarwanda'?'rw':'en')}}><option>{t('English')}</option><option>{t('Kinyarwanda')}</option></select></label></section>
        <aside className="settings-aside"><section className="buyer-card account-status"><h2>{t('Your account')}</h2><b>{t('Buyer account')}</b><div><span>{user?.email}</span><Check size={16}/></div><div><span>{user?.phone??t('No phone number')}</span></div></section><section className="buyer-card privacy-card"><h2>{t('You’re in control.')}</h2><p>{t('Your phone number is only shared when you choose to connect with a farmer. Your email stays private.')}</p><button onClick={()=>setPrivacyOpen(true)}>{t('Manage privacy preferences')} <span>→</span></button></section></aside></div>}
      {tab==='Business Profile' && <section className="buyer-card settings-simple"><h2>{t('Business profile')}</h2><p>{t('Share a little about the business you are sourcing for.')}</p><div className="settings-two-col"><label className="settings-field"><span>{t('Business name')}</span><input defaultValue="Mugenzi Restaurant"/></label><label className="settings-field"><span>{t('Business type')}</span><select defaultValue="Restaurant"><option>{t('Restaurant')}</option><option>{t('Retail market')}</option><option>{t('Hotel')}</option><option>{t('Institution')}</option></select></label></div><label className="settings-field full"><span>{t('Business address')}</span><input defaultValue="Kigali, Rwanda"/></label></section>}
      {tab==='Notifications' && <section className="buyer-card settings-simple"><h2>{t('Notification preferences')}</h2>{['New inquiry responses','Saved product price updates','Farmer connection updates','Marketplace announcements'].map((label,index)=><label className="switch-row" key={label}><span>{t(label)}</span><input type="checkbox" defaultChecked={index<3}/></label>)}</section>}
      {tab==='Security' && <section className="buyer-card password-card"><div><h2>{t('Password & security')}</h2><p>{t('Use a strong password to protect your account.')}</p></div><button className="outline-button" onClick={()=>setPasswordOpen(true)}>{t('Change password')}</button></section>}
      {privacyOpen&&<div className="buyer-modal-backdrop"><div className="buyer-modal"><button className="modal-x" onClick={()=>setPrivacyOpen(false)} aria-label={t('Close')}><X size={18}/></button><h2>{t('Privacy preferences')}</h2><label className="switch-row"><span>{t('Share phone number with farmers')}</span><input type="checkbox" defaultChecked/></label><label className="switch-row"><span>{t('Allow farmer follow-up')}</span><input type="checkbox" defaultChecked/></label><button className="buyer-primary" onClick={()=>setPrivacyOpen(false)}>{t('Save preferences')}</button></div></div>}
      {passwordOpen&&<div className="buyer-modal-backdrop"><div className="buyer-modal"><button className="modal-x" onClick={()=>setPasswordOpen(false)} aria-label={t('Close')}><X size={18}/></button><h2>{t('Change password')}</h2>{passwordError&&<div className="form-error" role="alert">{t(passwordError)}</div>}<label className="settings-field full"><span>{t('Current password')}</span><input type="password" autoComplete="current-password" value={passwords.current} onChange={e=>setPasswords({...passwords,current:e.target.value})}/></label><label className="settings-field full"><span>{t('New password')}</span><input type="password" autoComplete="new-password" value={passwords.next} onChange={e=>setPasswords({...passwords,next:e.target.value})}/></label><label className="settings-field full"><span>{t('Confirm new password')}</span><input type="password" autoComplete="new-password" value={passwords.confirm} onChange={e=>setPasswords({...passwords,confirm:e.target.value})}/></label><button className="buyer-primary" disabled={passwordSubmitting} onClick={()=>void changePassword()}>{passwordSubmitting?t('Updating…'):t('Update password')}</button></div></div>}
    </div>
  )
}
