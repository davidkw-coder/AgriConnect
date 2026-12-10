import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Flag, Search, ShieldCheck } from 'lucide-react'
import AdminToast from '../../components/admin/AdminToast'
import { useReports } from '../../hooks/useReports'
import type { PlatformReport } from '../../types/report.types'
import { useLanguage } from '../../i18n/LanguageProvider'

type ReportFilter = 'open' | 'all' | 'under_review' | 'resolved' | 'dismissed'
const pageSize = 5

function isOpen(report: PlatformReport) {
  return report.status === 'pending' || report.status === 'under_review'
}

function reportSubject(report: PlatformReport) {
  if (report.itemType === 'Product listing') return `${report.reportedItem} · Listing #${report.reportedItemId}`
  return report.reportedItem ?? report.reportedUser ?? report.itemType
}

export default function ReportsAndSafety() {
  const { reports, updateReport, loading, error } = useReports()
  const { t } = useLanguage()
  const [selectedId, setSelectedId] = useState('RP-0418')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ReportFilter>('open')
  const [page, setPage] = useState(1)
  const [dismissTarget, setDismissTarget] = useState<PlatformReport | null>(null)
  const [policyOpen, setPolicyOpen] = useState(false)
  const [resolution, setResolution] = useState('Request listing correction')
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)

  const filteredReports = useMemo(() => reports.filter(report => {
    const matchesStatus = filter === 'open' ? isOpen(report) : filter === 'all' ? true : report.status === filter
    const term = query.trim().toLowerCase()
    const matchesQuery = !term || [report.id, report.type, report.reportedItem, report.reportedItemId, report.reporterName, report.reportedUser].some(value => value?.toLowerCase().includes(term))
    return matchesStatus && matchesQuery
  }), [filter, query, reports])
  const pageCount = Math.max(1, Math.ceil(filteredReports.length / pageSize))
  const pageReports = filteredReports.slice((page - 1) * pageSize, page * pageSize)
  const selected = reports.find(report => report.id === selectedId) ?? reports[0]
  const openCount = reports.filter(isOpen).length
  const highPriorityCount = reports.filter(report => isOpen(report) && (report.priority === 'high' || report.priority === 'critical')).length
  const resolvedCount = reports.filter(report => report.status === 'resolved').length

  const selectReport = async (report: PlatformReport) => {
    setSelectedId(report.id)
    setResolution(report.resolutionNote ?? 'Request listing correction')
    if (report.status === 'pending') {
      try {
        await updateReport(report.id, 'under_review')
      } catch {
        // The workspace surfaces the API error.
      }
    }
  }
  const resolveReport = async () => {
    if (!selected) return
    setSaving(true)
    try {
      await updateReport(selected.id, 'resolved')
      setToast(`${t('Case')} #${selected.id} ${t('resolved.')}`)
    } catch {
      // The workspace surfaces the API error.
    } finally {
      setSaving(false)
    }
  }
  const dismissReport = async () => {
    if (!dismissTarget) return
    setSaving(true)
    try {
      await updateReport(dismissTarget.id, 'dismissed')
      setToast(`${t('Case')} #${dismissTarget.id} ${t('dismissed.')}`)
      setDismissTarget(null)
    } catch {
      // The workspace surfaces the API error.
    } finally {
      setSaving(false)
    }
  }
  const changeFilter = (value: ReportFilter) => {
    setFilter(value)
    setPage(1)
  }

  return (
    <div className="admin-page reports-page">
      <div className="admin-page-heading">
        <div><span className="admin-breadcrumb">{t('OPERATIONS / REPORTS & SAFETY')}</span><h1>{t('Reports & safety')}</h1><p>{t('Review community reports fairly and protect a trusted marketplace.')}</p></div>
        <div className="report-policy-wrap"><button className="admin-outline-button" onClick={() => setPolicyOpen(!policyOpen)} aria-expanded={policyOpen}><ShieldCheck size={13}/> {t('Safety policy')} <ArrowRight size={12}/></button>{policyOpen && <div className="report-policy-popover"><strong>{t('Review with care')}</strong><p>{t('Consider the report and listing details before changing the case status. Status updates are recorded on the server.')}</p><button onClick={() => setPolicyOpen(false)}>{t('Got it')}</button></div>}</div>
      </div>
      {error&&<p className="admin-form-error" role="alert">{t(error)}</p>}

      <section className="report-stat-grid" aria-label="Report statistics">
        <article className="admin-panel"><span>{t('Open reports')}</span><strong>{String(openCount).padStart(2, '0')}</strong></article>
        <article className="admin-panel"><span>{t('High priority')}</span><strong className="report-stat-alert">{String(highPriorityCount).padStart(2, '0')}</strong></article>
        <article className="admin-panel"><span>{t('Resolved reports')}</span><strong>{resolvedCount}</strong></article>
        <article className="admin-panel"><span>{t('Median response')}</span><strong aria-label={t('Median response time unavailable')}>—</strong></article>
      </section>

      <div className="reports-workspace">
        <section className="admin-panel report-queue-panel">
          <div className="report-queue-heading"><h2>{t('Report queue')}</h2><label><span className="sr-only">{t('Filter reports')}</span><select value={filter} onChange={event => changeFilter(event.target.value as ReportFilter)}><option value="open">{t('All open')}</option><option value="all">{t('All reports')}</option><option value="under_review">{t('Under review')}</option><option value="resolved">{t('Resolved')}</option><option value="dismissed">{t('Dismissed')}</option></select><ChevronDown size={11}/></label></div>
          <label className="admin-user-search report-search"><Search size={13}/><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder={t('Search report or listing ID')} aria-label={t('Search report or listing ID')}/></label>
          <div className="report-table">
            <div className="report-table-row report-table-head"><span>{t('CASE / REASON')}</span><span>{t('REPORTED')}</span><span>{t('PRIORITY')}</span></div>
            {loading&&<p className="admin-table-empty">{t('Loading reports…')}</p>}
            {pageReports.map(report => <button type="button" className={`report-table-row${selected?.id === report.id ? ' selected' : ''}`} key={report.id} onClick={() => selectReport(report)}>
              <span className="report-case"><strong>#{report.id} · {t(report.type === 'Misleading product description' ? 'Misleading listing' : report.type)}</strong><small>{reportSubject(report)}</small></span>
              <span className="report-date">{report.createdAt}</span><span className={`report-priority ${report.priority}`}>{report.priority === 'high' || report.priority === 'critical' ? t('High') : t('Normal')}</span>
            </button>)}
            {!loading&&pageReports.length === 0 && <div className="admin-table-empty"><Flag size={20}/><strong>{t('No reports found')}</strong><span>{t('Try another search or filter.')}</span></div>}
          </div>
          <footer className="report-queue-footer"><span>{t('Showing')} {filteredReports.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredReports.length)} {t('of')} {filteredReports.length} {filter === 'open' ? `${t('open')} ` : ''}{t('reports')}</span><div><button aria-label={t('Previous page')} disabled={page <= 1} onClick={() => setPage(current => current - 1)}><ChevronLeft size={12}/></button>{Array.from({ length:pageCount }, (_, index) => <button className={page === index + 1 ? 'current' : ''} key={index + 1} onClick={() => setPage(index + 1)}>{index + 1}</button>)}<button aria-label={t('Next page')} disabled={page >= pageCount} onClick={() => setPage(current => current + 1)}><ChevronRight size={12}/></button></div></footer>
        </section>

        {selected ? <section className="admin-panel report-detail-panel" aria-label={`${t('Details for report')} ${selected.id}`}>
          <header className="report-detail-header"><div><h2>{t('Case')} #{selected.id}</h2><strong>{t(selected.type)}</strong><small>{t('Submitted by')} {selected.reporterName} · {selected.createdAt}</small></div><span className={`report-priority ${selected.priority}`}>{selected.priority === 'high' || selected.priority === 'critical' ? t('High priority') : `${t(selected.priority)} ${t('priority')}`}</span></header>
          <section className="report-detail-section"><h3>{t('REPORTER’S NOTE')}</h3><blockquote>“{selected.reporterNote}”</blockquote></section>
          {selected.reportedItem && <section className="report-detail-section"><h3>{t('RELATED')} {t(selected.itemType === 'Product listing' ? 'LISTING' : 'CONTENT')}</h3><div className="reported-listing"><div><strong>{selected.reportedItem}</strong><small>{selected.reportedItemId ? `#${selected.reportedItemId} · ` : ''}{selected.reportedUser}</small></div><Link to={selected.itemType === 'Product listing' ? '/admin/product-moderation' : '/admin/users'}>{t('View')} <ArrowRight size={11}/></Link></div></section>}
          <section className="report-detail-section report-history"><h3>{t('REVIEW HISTORY')}</h3><p><strong>{t('Case opened')}</strong><small>{selected.createdAt}</small></p>{selected.status !== 'pending' && <p><strong>{t('Status')}: {t(selected.status === 'under_review' ? 'Under review' : selected.status[0].toUpperCase() + selected.status.slice(1))}</strong></p>}</section>
          {selected.status !== 'resolved' && selected.status !== 'dismissed' && <label className="report-resolution"><span className="sr-only">{t('Resolution')}</span><select value={resolution} onChange={event => setResolution(event.target.value)}><option value="Request listing correction">{t('Request listing correction')}</option><option value="Remove listing">{t('Remove listing')}</option><option value="Contact reporter">{t('Contact reporter')}</option><option value="No action needed">{t('No action needed')}</option></select><ChevronDown size={12}/></label>}
          {selected.status === 'resolved' || selected.status === 'dismissed' ? <div className={`report-completed ${selected.status}`} role="status">{selected.status === 'resolved' ? t('Case resolved') : t('Report dismissed')}</div> : <div className="report-detail-actions"><button className="admin-outline-button" onClick={() => setDismissTarget(selected)} disabled={saving}>{t('Dismiss report')}</button><button className="admin-primary-button" onClick={() => void resolveReport()} disabled={saving}>{saving?t('Saving…'):t('Resolve case')}</button></div>}
        </section> : <section className="admin-panel admin-empty-detail">{t('Select a report to review.')}</section>}
      </div>

      {dismissTarget && <div className="admin-modal-backdrop"><div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="dismiss-report-heading"><h2 id="dismiss-report-heading">{t('Dismiss case')} #{dismissTarget.id}?</h2><p className="admin-dialog-description">{t('This report will be marked as dismissed.')}</p><div className="admin-modal-actions"><button className="admin-outline-button" onClick={() => setDismissTarget(null)} disabled={saving}>{t('Cancel')}</button><button className="admin-danger-button" onClick={() => void dismissReport()} disabled={saving}>{saving?t('Saving…'):t('Dismiss report')}</button></div></div></div>}
      <AdminToast message={t(toast)} onClose={() => setToast('')}/>
    </div>
  )
}
