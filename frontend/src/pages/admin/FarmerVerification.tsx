import { useMemo, useState } from 'react'
import { ArrowRight, BadgeCheck, Check, FileText, Search } from 'lucide-react'
import AdminDialog from '../../components/admin/AdminDialog'
import AdminToast from '../../components/admin/AdminToast'
import { useAdminWorkspace } from '../../hooks/useAdminWorkspace'
import type { AdminVerificationStatus, FarmerApplication } from '../../types/admin.types'
import { useLanguage } from '../../i18n/LanguageProvider'

type VerificationTab = 'Pending' | 'Approved' | 'Rejected'
type DialogMode = 'policy' | 'approve' | 'reject' | 'changes' | null
const statusClass = (status: AdminVerificationStatus) => status === 'Approved' ? 'approved' : status === 'Rejected' ? 'rejected' : status === 'Under review' ? 'under-review' : 'pending'

export default function FarmerVerification() {
  const { applications, setApplicationStatus } = useAdminWorkspace()
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState<VerificationTab>('Pending')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('AVF-0241')
  const [dialog, setDialog] = useState<DialogMode>(null)
  const [document, setDocument] = useState<{ name:string; metadata:string } | null>(null)
  const [reviewNote, setReviewNote] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const pendingCount = applications.filter(application => application.status === 'Pending review' || application.status === 'Under review').length
  const filtered = useMemo(() => applications.filter(application => {
    const query = search.trim().toLowerCase()
    const tabMatches = activeTab === 'Pending'
      ? application.status === 'Pending review' || application.status === 'Under review' || application.status === 'More information required'
      : application.status === activeTab
    return tabMatches && (!query || `${application.name} ${application.farmName} ${application.district}`.toLowerCase().includes(query))
  }), [applications, activeTab, search])
  const selected: FarmerApplication | undefined = filtered.find(application => application.id === selectedId) ?? filtered[0]
  const visible = filtered.slice(0, 5)

  const applyAction = (status: AdminVerificationStatus) => {
    if (!selected) return
    if ((status === 'Rejected' || status === 'More information required') && reviewNote.trim().length < 6) {
      setError(t(status === 'Rejected' ? 'Add a short reason before rejecting this application.' : 'Describe the changes or information required.'))
      return
    }
    setApplicationStatus(selected.id, status, reviewNote.trim() || undefined)
    setDialog(null)
    setReviewNote('')
    setError('')
    setMessage(t(status === 'Approved' ? 'Farmer application approved.' : status === 'Rejected' ? 'Application rejected with a reason.' : 'Changes requested from the applicant.'))
  }
  const selectTab = (tab: VerificationTab) => {
    setActiveTab(tab)
    const first = applications.find(application => tab === 'Pending'
      ? application.status === 'Pending review' || application.status === 'Under review' || application.status === 'More information required'
      : application.status === tab)
    setSelectedId(first?.id ?? '')
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div><span className="admin-breadcrumb">{t('OPERATIONS / FARMER VERIFICATION')}</span><h1>{t('Farmer verification')}</h1><p>{t('Review farmer applications and build buyer confidence.')}</p></div>
        <button className="admin-outline-button" onClick={() => setDialog('policy')}>{t('Verification policy')} <ArrowRight size={12}/></button>
      </div>
      <div className="admin-verification-layout">
        <section className="admin-panel admin-applications-panel">
          <div className="admin-applications-title"><h2>{t('Applications')}</h2><span>{pendingCount} {t('pending')}</span></div>
          <label className="admin-application-search"><Search size={12}/><input aria-label={t('Search farmer applications')} placeholder={t('Search farmer or cooperative')} value={search} onChange={event => setSearch(event.target.value)}/></label>
          <div className="admin-verification-tabs" role="tablist">
            {(['Pending','Approved','Rejected'] as VerificationTab[]).map(tab => <button key={tab} role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'active' : ''} onClick={() => selectTab(tab)}>{t(tab)}</button>)}
          </div>
          <div className="admin-application-list">
            {visible.map(application => <button key={application.id} className={`admin-application-item${selected?.id === application.id ? ' selected' : ''}`} onClick={() => setSelectedId(application.id)}>
              <strong>{application.name}</strong><span>{application.district} • {t(application.products.split(',')[0])}</span><small>{application.submitted}</small>
              {selected?.id === application.id ? <em>{t('Reviewing')}</em> : <ArrowRight size={13}/>}
            </button>)}
            {!visible.length && <div className="admin-empty-list">{t('No applications match this view.')}</div>}
          </div>
          <div className="admin-application-footer">{t('Showing')} {Math.min(visible.length, 5)} {t('of')} {filtered.length || (activeTab === 'Pending' ? 24 : 0)} {t('applications')}</div>
        </section>
        <section className="admin-panel admin-verification-detail">
          {selected ? <>
            <header className="admin-verification-detail-head">
              <div className="admin-document-icon"><FileText size={23}/></div>
              <div><h2>{selected.name}</h2><p>{selected.farmName} · {t('Application')} #{selected.id}</p></div>
              <span className={`admin-status-pill ${statusClass(selected.status)}`}>{selected.status}</span>
            </header>
            <section className="admin-farmer-information"><h3>{t('Farmer information')}</h3><div className="admin-farmer-facts">
              <div><span>{t('FULL NAME')}</span><strong>{selected.name}</strong></div><div><span>{t('PHONE NUMBER')}</span><strong>{selected.phone}</strong></div>
              <div><span>{t('DISTRICT / SECTOR')}</span><strong>{selected.district} / {selected.sector}</strong></div><div><span>{t('FARM TYPE')}</span><strong>{t(selected.farmType)}</strong></div>
              <div><span>{t('MAIN PRODUCTS')}</span><strong>{t(selected.products)}</strong></div><div><span>{t('FARM SIZE')}</span><strong>{t(selected.farmSize)}</strong></div>
            </div></section>
            <section className="admin-documents-section"><h3>{t('Supporting documents')}</h3><p>{t('Documents are stored securely and visible to reviewers only.')}</p>
              <div className="admin-document-grid">{selected.documents.map(item => <button key={item.id} className="admin-document-card" onClick={() => setDocument(item)}><FileText size={17}/><span><strong>{item.name}</strong><small>{item.metadata}</small></span></button>)}</div>
            </section>
            <div className="admin-verification-checks"><strong><Check size={12}/> {t('Identity details match submitted documents')}</strong><span><Check size={12}/> {t('Contact verified')}</span><span><Check size={12}/> {t('Farm location provided')}</span></div>
            {selected.reviewNote && <p className="admin-review-note"><strong>{t('Latest review note')}:</strong> {selected.reviewNote}</p>}
            <div className="admin-reviewer-line">{t('Reviewed by Alice Ingabire')} · {selected.status === 'Pending review' ? t('Not yet decided') : t(selected.status)}</div>
            {selected.status !== 'Approved' && selected.status !== 'Rejected' ? <div className="admin-verification-actions">
              <button className="admin-outline-button" onClick={() => { setReviewNote(''); setError(''); setDialog('changes') }}>{t('Request changes')}</button>
              <button className="admin-outline-button" onClick={() => { setReviewNote(''); setError(''); setDialog('reject') }}>{t('Reject')}</button>
              <button className="admin-primary-button" onClick={() => applyAction('Approved')}>{t('Approve farmer')}</button>
            </div> : <div className="admin-verification-complete"><BadgeCheck size={15}/>{selected.status === 'Approved' ? t('This farmer application is approved in the local preview.') : t('This application was rejected in the local preview.')}</div>}
          </> : <div className="admin-empty-detail">{t('Select an application to review.')}</div>}
        </section>
      </div>
      <AdminToast message={t(message)} onClose={() => setMessage('')}/>
      {dialog === 'policy' && <AdminDialog title={t('Farmer verification policy')} onClose={() => setDialog(null)}>
        <p className="admin-dialog-description">{t('Review the farmer’s identity, farm location, and submitted documents. This is a local demonstration; approval does not represent verification by a government authority.')}</p>
        <ul className="admin-policy-list"><li>{t('Confirm the applicant’s name and contact details.')}</li><li>{t('Check that farm location and main activities are provided.')}</li><li>{t('Approve only after the submitted information is complete.')}</li></ul>
        <button className="admin-primary-button full-width" onClick={() => setDialog(null)}>{t('Understood')}</button>
      </AdminDialog>}
      {document && <AdminDialog title={document.name} onClose={() => setDocument(null)}>
        <div className="admin-document-preview"><FileText size={32}/><strong>{t(document.metadata.split(' · ')[0])}</strong><p>{t('Sample document preview')}</p><span>{t('This demonstration record does not contain an uploaded file.')}</span></div>
        <button className="admin-outline-button full-width" onClick={() => setDocument(null)}>{t('Close preview')}</button>
      </AdminDialog>}
      {(dialog === 'reject' || dialog === 'changes') && <AdminDialog title={t(dialog === 'reject' ? 'Reject application' : 'Request more information')} onClose={() => setDialog(null)}>
        <p className="admin-dialog-description">{t(dialog === 'reject' ? 'Provide a reason so the farmer understands why the application was rejected.' : 'Tell the farmer what information or changes are needed to continue the review.')}</p>
        <label className="admin-modal-field">{t(dialog === 'reject' ? 'Reason for rejection' : 'Information required')}<textarea rows={4} value={reviewNote} onChange={event => setReviewNote(event.target.value)} placeholder={t(dialog === 'reject' ? 'Enter a clear reason...' : 'Describe the required information...')}/></label>
        {error && <p className="admin-form-error" role="alert">{t(error)}</p>}
        <div className="admin-modal-actions"><button className="admin-outline-button" onClick={() => setDialog(null)}>{t('Cancel')}</button><button className={dialog === 'reject' ? 'admin-danger-button' : 'admin-primary-button'} onClick={() => applyAction(dialog === 'reject' ? 'Rejected' : 'More information required')}>{t(dialog === 'reject' ? 'Reject application' : 'Send request')}</button></div>
      </AdminDialog>}
    </div>
  )
}
