import { useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { Check, SlidersHorizontal } from 'lucide-react'
import AdminToast from '../../components/admin/AdminToast'
import { usePlatformSettings } from '../../hooks/usePlatformSettings'
import type { PlatformSettings } from '../../types/settings.types'
import { useLanguage } from '../../i18n/LanguageProvider'

const settingsSchema = z.object({
  platformName:z.string().trim().min(2, 'Enter a platform name.'),
  contactEmail:z.string().trim().email('Enter a valid support email.'),
  contactPhone:z.string().trim().min(7, 'Enter a valid support phone number.'),
  defaultLanguage:z.string().min(1, 'Choose a language.'),
  currency:z.literal('RWF'),
  timezone:z.string().min(1),
  dateFormat:z.string().min(1),
  availableLanguages:z.string().trim().min(1, 'Enter at least one language.'),
  marketplaceControls:z.object({
    newUserRegistrations:z.boolean(),
    farmerVerification:z.boolean(),
    listingApproval:z.boolean(),
    maintenanceMode:z.boolean(),
  }),
  notifications:z.object({
    pendingVerifications:z.boolean(),
    highPriorityReports:z.boolean(),
    weeklyPlatformSummary:z.boolean(),
    newRegistrations:z.boolean(),
    productSubmissions:z.boolean(),
    buyerInquiries:z.boolean(),
  }),
  security:z.object({
    confirmModerationActions:z.boolean(),
    notifyNewAdminSessions:z.boolean(),
    requireTwoStepVerification:z.boolean(),
  }),
})

type SettingsTab = 'General' | 'Notifications' | 'Access & security' | 'Audit log'
const tabs: SettingsTab[] = ['General', 'Notifications', 'Access & security', 'Audit log']

export default function PlatformSettings() {
  const { settings, saveSettings } = usePlatformSettings()
  const { t } = useLanguage()
  const [tab, setTab] = useState<SettingsTab>('General')
  const [toast, setToast] = useState('')
  const { register, handleSubmit, formState:{ errors } } = useForm<PlatformSettings>({
    resolver:zodResolver(settingsSchema),
    defaultValues:settings,
  })

  const onSave = (values: PlatformSettings) => {
    saveSettings(values)
    setToast(t('Platform settings saved.'))
  }

  return (
    <div className="admin-page settings-page">
      <div className="admin-page-heading">
        <div><span className="admin-breadcrumb">{t('OPERATIONS / PLATFORM SETTINGS')}</span><h1>{t('Platform settings')}</h1><p>{t('Configure the marketplace and manage operational preferences.')}</p></div>
        <button form="platform-settings-form" type="submit" className="admin-primary-button"><Check size={12}/> {t('Save changes')}</button>
      </div>
      <nav className="settings-tabs" aria-label={t('Platform settings sections')}>{tabs.map(item => <button key={item} type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{t(item)}</button>)}</nav>
      <form id="platform-settings-form" onSubmit={handleSubmit(onSave)} noValidate>
        {tab === 'General' && <div className="settings-grid">
          <div className="settings-column">
            <section className="admin-panel settings-panel platform-details-panel">
              <h2>{t('Platform details')}</h2><p>{t('The information displayed across AgriConnect Rwanda.')}</p>
              <label className="settings-field">{t('Platform name')}<input {...register('platformName')}/>{errors.platformName && <small className="admin-field-error">{t(errors.platformName.message ?? '')}</small>}</label>
              <div className="settings-field-pair">
                <label className="settings-field">{t('Support email')}<input type="email" {...register('contactEmail')}/>{errors.contactEmail && <small className="admin-field-error">{t(errors.contactEmail.message ?? '')}</small>}</label>
                <label className="settings-field">{t('Support phone')}<input type="tel" {...register('contactPhone')}/>{errors.contactPhone && <small className="admin-field-error">{t(errors.contactPhone.message ?? '')}</small>}</label>
              </div>
              <div className="settings-field-pair">
                <label className="settings-field">{t('Default language')}<select {...register('defaultLanguage')}><option>English</option><option>Kinyarwanda</option></select></label>
                <label className="settings-field">{t('Currency')}<select {...register('currency')}><option value="RWF">{t('Rwandan franc (RWF)')}</option></select></label>
              </div>
            </section>
            <section className="admin-panel settings-panel regional-panel">
              <h2>{t('Regional preferences')}</h2>
              <label className="settings-field">{t('Timezone')}<select {...register('timezone')}><option>Africa / Kigali (UTC +02:00)</option><option>UTC</option></select></label>
              <div className="settings-field-pair">
                <label className="settings-field">{t('Date format')}<select {...register('dateFormat')}><option>DD MMM YYYY</option><option>DD/MM/YYYY</option><option>YYYY-MM-DD</option></select></label>
                <label className="settings-field">{t('Available languages')}<input {...register('availableLanguages')}/></label>
              </div>
            </section>
          </div>
          <div className="settings-column">
            <section className="admin-panel settings-panel setting-toggle-panel">
              <h2>{t('Marketplace controls')}</h2>
              <ToggleRow title="New user registrations" detail="Allow new farmers and buyers to join." input={register('marketplaceControls.newUserRegistrations')}/>
              <ToggleRow title="Farmer verification" detail="Review before awarding verified status." input={register('marketplaceControls.farmerVerification')}/>
              <ToggleRow title="Listing approval" detail="Review new products before publishing." input={register('marketplaceControls.listingApproval')}/>
              <ToggleRow title="Maintenance mode" detail="Pause public access to the marketplace." input={register('marketplaceControls.maintenanceMode')}/>
            </section>
            <section className="admin-panel settings-panel setting-toggle-panel admin-notifications-panel">
              <h2>{t('Admin notifications')}</h2>
              <ToggleRow title="Pending verifications" input={register('notifications.pendingVerifications')}/>
              <ToggleRow title="High-priority reports" input={register('notifications.highPriorityReports')}/>
              <ToggleRow title="Weekly platform summary" input={register('notifications.weeklyPlatformSummary')}/>
            </section>
          </div>
        </div>}
        {tab === 'Notifications' && <section className="admin-panel settings-panel settings-tab-panel">
          <div className="settings-tab-intro"><div className="settings-tab-icon"><SlidersHorizontal size={17}/></div><div><h2>{t('Admin notifications')}</h2><p>{t('Choose which marketplace events appear in your operations inbox.')}</p></div></div>
          <ToggleRow title="New user registrations" detail="Receive a notification when a farmer or buyer joins." input={register('notifications.newRegistrations')}/>
          <ToggleRow title="Farmer verification requests" detail="Stay informed when a farmer submits documents for review." input={register('notifications.pendingVerifications')}/>
          <ToggleRow title="New product submissions" detail="Receive a notification when a listing needs approval." input={register('notifications.productSubmissions')}/>
          <ToggleRow title="High-priority reports" detail="Be alerted to reports marked high or critical priority." input={register('notifications.highPriorityReports')}/>
          <ToggleRow title="Buyer inquiries" detail="Receive a summary of inquiry activity across the marketplace." input={register('notifications.buyerInquiries')}/>
          <ToggleRow title="Weekly platform summary" detail="Get a weekly overview of platform activity." input={register('notifications.weeklyPlatformSummary')}/>
        </section>}
        {tab === 'Access & security' && <section className="admin-panel settings-panel settings-tab-panel">
          <div className="settings-tab-intro"><div className="settings-tab-icon"><SlidersHorizontal size={17}/></div><div><h2>{t('Access & security preferences')}</h2><p>{t('These local preview preferences do not change server access or account security.')}</p></div></div>
          <ToggleRow title="Confirm moderation actions" detail="Ask for confirmation before resolving or dismissing a case." input={register('security.confirmModerationActions')}/>
          <ToggleRow title="Notify about new admin sessions" detail="Show a notification when another administrator signs in." input={register('security.notifyNewAdminSessions')}/>
          <ToggleRow title="Two-step verification reminder" detail="Display a reminder to administrators to enable two-step verification." input={register('security.requireTwoStepVerification')}/>
          <div className="settings-safety-note"><strong>{t('Frontend demonstration')}</strong><span>{t('Changes made here are preferences for this browser session only. No account permissions or authentication settings are changed.')}</span></div>
        </section>}
        {tab === 'Audit log' && <section className="admin-panel settings-panel settings-tab-panel">
          <div className="settings-tab-intro"><div className="settings-tab-icon"><SlidersHorizontal size={17}/></div><div><h2>{t('Recent activity')}</h2><p>{t('A local sample of administrative changes in the platform preview.')}</p></div></div>
          <div className="settings-audit-table"><div className="settings-audit-row settings-audit-head"><span>{t('ACTIVITY')}</span><span>{t('ADMIN')}</span><span>{t('DATE')}</span></div>
            <div className="settings-audit-row"><strong>{t('Updated marketplace settings')}</strong><span>{t('Admin')}</span><span>{t('Today')}, 10:42</span></div>
            <div className="settings-audit-row"><strong>{t('Reviewed farmer verification')}</strong><span>Alice Ingabire</span><span>{t('Today')}, 09:18</span></div>
            <div className="settings-audit-row"><strong>{t('Approved a product listing')}</strong><span>{t('Admin')}</span><span>{t('Yesterday')}, 16:25</span></div>
            <div className="settings-audit-row"><strong>{t('Updated Vegetables category')}</strong><span>{t('Admin')}</span><span>{t('Yesterday')}, 14:06</span></div>
          </div>
        </section>}
      </form>
      <AdminToast message={t(toast)} onClose={() => setToast('')}/>
    </div>
  )
}

function ToggleRow({ title, detail, input }: { title: string; detail?: string; input: UseFormRegisterReturn }) {
  const { t } = useLanguage()
  return <label className="settings-toggle-row"><span><strong>{t(title)}</strong>{detail && <small>{t(detail)}</small>}</span><input type="checkbox" {...input}/><i aria-hidden="true"/></label>
}
