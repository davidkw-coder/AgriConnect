import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import AdminDialog from '../../components/admin/AdminDialog'
import AdminToast from '../../components/admin/AdminToast'
import { useAdminWorkspace } from '../../hooks/useAdminWorkspace'
import type { ModerationProduct, ProductModerationStatus } from '../../types/admin.types'
import { getApiErrorMessage } from '../../api/client'
import { useLanguage } from '../../i18n/LanguageProvider'

type ProductTab = 'Approved' | 'Rejected'
type DialogMode = 'guidelines' | 'disable' | null
const statusClass = (status: ProductModerationStatus) => status === 'Approved' ? 'approved' : status === 'Flagged' ? 'flagged' : status === 'Rejected' ? 'rejected' : 'pending'

export default function ProductModeration() {
  const { moderationProducts, setProductStatus, loading, error: workspaceError } = useAdminWorkspace()
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState<ProductTab>('Approved')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogMode>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [moderating, setModerating] = useState(false)
  const pageSize = 5
  const filtered = useMemo(() => moderationProducts.filter(product => {
    const query = search.trim().toLowerCase()
    return product.status === activeTab && (!query || `${product.name} ${product.farmer} ${product.id}`.toLowerCase().includes(query))
  }), [moderationProducts, activeTab, search])
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  const selected: ModerationProduct | undefined = filtered.find(product => product.id === selectedId) ?? filtered[0]
  const approvedCount = moderationProducts.filter(product => product.status === 'Approved').length
  const rejectedCount = moderationProducts.filter(product => product.status === 'Rejected').length

  const changeStatus = async (status: ProductModerationStatus) => {
    if (!selected) return
    if (status === 'Rejected' && reason.trim().length < 6) {
      setError(t('Add a short reason before rejecting this listing.'))
      return
    }
    setModerating(true)
    setError('')
    try {
      await setProductStatus(selected.id, status, reason.trim() || undefined)
      setDialog(null)
      setReason('')
      setMessage(t(status === 'Approved' ? 'Product listing restored.' : 'Product listing disabled.'))
    } catch (requestError) {
      setError(t(getApiErrorMessage(requestError, 'Could not update this listing.')))
    } finally {
      setModerating(false)
    }
  }
  const selectTab = (tab: ProductTab) => {
    setActiveTab(tab)
    setPage(1)
    const first = moderationProducts.find(product => product.status === tab)
    setSelectedId(first?.id ?? '')
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div><span className="admin-breadcrumb">{t('OPERATIONS / PRODUCT MODERATION')}</span><h1>{t('Product listings')}</h1><p>{t('Manage active and disabled marketplace listings. New products are published when farmers submit them.')}</p></div>
        <button className="admin-outline-button" onClick={() => setDialog('guidelines')}>{t('Content guidelines')} <ArrowRight size={12}/></button>
      </div>
      <div className="admin-moderation-tabs" role="tablist" aria-label={t('Product moderation status')}>
        {([
          ['Approved', 'Active listings', approvedCount],
          ['Rejected', 'Disabled listings', rejectedCount],
        ] as [ProductTab, string, number][]).map(([tab, label, count]) => <button key={tab} role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'active' : ''} onClick={() => selectTab(tab)}><span>{t(label)}</span><strong>{count.toLocaleString()}</strong></button>)}
      </div>
      <div className="admin-moderation-layout">
        <section className="admin-panel admin-moderation-list-panel">
          <h2>{t(activeTab === 'Approved' ? 'Active products' : 'Disabled products')}</h2>
          <label className="admin-moderation-search"><Search size={12}/><input aria-label={t('Search products')} placeholder={t('Search product, farmer, or listing ID')} value={search} onChange={event => { setSearch(event.target.value); setPage(1) }}/></label>
          <div className="admin-moderation-table">
            <div className="admin-moderation-row admin-moderation-table-head"><span>{t('PRODUCT / FARMER')}</span><span>{t('SUBMITTED')}</span><span>{t('STATUS')}</span><span></span></div>
            {visible.map(product => <button key={product.id} className={`admin-moderation-row${selected?.id === product.id ? ' selected' : ''}`} onClick={() => setSelectedId(product.id)}>
              <span className="admin-moderation-name"><strong>{product.name}</strong><small>{product.farmer}</small></span><span>{product.submitted}</span><em className={`admin-status-pill ${statusClass(product.status)}`}>{t(product.status === 'Pending review' ? 'Pending' : product.status)}</em><ArrowRight size={13}/>
            </button>)}
            {loading&&<div className="admin-empty-list">{t('Loading product listings…')}</div>}
            {!loading&&!visible.length && <div className="admin-empty-list">{t(activeTab === 'Approved' ? 'No active listings match your search.' : 'No disabled listings match your search.')}</div>}
          </div>
          <footer className="admin-moderation-list-footer"><span>{t('Showing')} {visible.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} {t('of')} {filtered.length} {t('products')}</span><div><button disabled={page === 1} onClick={() => setPage(current => current - 1)} aria-label={t('Previous products')}><ArrowLeft size={12}/></button><span>{Array.from({ length:pages }, (_, index) => <button className={page === index + 1 ? 'current' : ''} key={index} onClick={() => setPage(index + 1)}>{index + 1}</button>)}</span><button disabled={page === pages} onClick={() => setPage(current => current + 1)} aria-label={t('Next products')}><ArrowRight size={12}/></button></div></footer>
        </section>
        <section className="admin-panel admin-product-preview">
          {selected ? <>
            <div className="admin-product-image"><img src={selected.image} alt={selected.name}/><span>{t(selected.category)}</span></div>
            <h2>{selected.name}</h2>
            <p className="admin-product-reference">#{selected.id} · {t('Submitted')} {selected.submitted}</p>
            <strong className="admin-product-price">RWF {selected.price.toLocaleString()} / {selected.unit}</strong>
            <div className="admin-product-farmer"><span>{t('FARMER')}</span><strong>{selected.farmer}</strong></div>
            <div className="admin-product-location"><span>{t('LOCATION')}</span><strong>{selected.district}</strong></div>
            <div className="admin-product-quality"><span>{t('DESCRIPTION')}</span><p>{selected.description||t('No description provided.')}</p><p>{selected.quantity.toLocaleString()} {selected.unit} {t('available')}</p></div>
            {selected.moderationReason && <p className="admin-review-note"><strong>{t('Review note')}:</strong> {selected.moderationReason}</p>}
            {selected.status === 'Approved'
              ? <div className="admin-product-review-actions"><button className="admin-danger-button" onClick={() => { setError(''); setReason(''); setDialog('disable') }} disabled={moderating}>{t('Disable listing')}</button></div>
              : <div className="admin-product-review-actions"><button className="admin-primary-button" onClick={() => void changeStatus('Approved')} disabled={moderating}>{moderating?t('Restoring…'):t('Restore listing')}</button></div>}
          </> : <div className="admin-empty-detail">{loading?t('Loading product details…'):t('Select a product to preview.')}</div>}
        </section>
      </div>
      {(workspaceError||error)&&<p className="admin-form-error" role="alert">{t(error||workspaceError||'')}</p>}
      <AdminToast message={t(message)} onClose={() => setMessage('')}/>
      {dialog === 'guidelines' && <AdminDialog title={t('Product content guidelines')} onClose={() => setDialog(null)}>
        <p className="admin-dialog-description">{t('Listings should represent real, locally available agricultural products with clear details for buyers.')}</p>
        <ul className="admin-policy-list"><li>{t('Use clear, accurate product photos and descriptions.')}</li><li>{t('Include a valid RWF price, unit, and available quantity.')}</li><li>{t('Reject prohibited, misleading, or duplicate listings.')}</li></ul>
        <button className="admin-primary-button full-width" onClick={() => setDialog(null)}>{t('Understood')}</button>
      </AdminDialog>}
      {dialog === 'disable' && <AdminDialog title={t('Disable product listing')} onClose={() => setDialog(null)}>
        <p className="admin-dialog-description">{t('Provide a reason for disabling this listing. The listing will be hidden from the marketplace.')}</p>
        <label className="admin-modal-field">{t('Reason for disabling')}<textarea rows={4} value={reason} onChange={event => setReason(event.target.value)} placeholder={t('Enter a clear reason...')}/></label>
        {error && <p className="admin-form-error" role="alert">{t(error)}</p>}
        <div className="admin-modal-actions"><button className="admin-outline-button" onClick={() => setDialog(null)} disabled={moderating}>{t('Cancel')}</button><button className="admin-danger-button" onClick={() => void changeStatus('Rejected')} disabled={moderating}>{moderating?t('Disabling…'):t('Disable listing')}</button></div>
      </AdminDialog>}
    </div>
  )
}
