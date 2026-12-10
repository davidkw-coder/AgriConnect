import { useState } from 'react'
import { ArrowDownToLine, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import AdminToast from '../../components/admin/AdminToast'
import { useAdminWorkspace } from '../../hooks/useAdminWorkspace'
import { downloadCsv } from '../../utils/downloadCsv'
import { initialAdminUsers } from '../../data/adminWorkspace'
import { useReports } from '../../hooks/useReports'
import { useLanguage } from '../../i18n/LanguageProvider'

const growthData = [
  { month:'Jan', farmers:800, buyers:560 },
  { month:'Feb', farmers:1050, buyers:760 },
  { month:'Mar', farmers:930, buyers:650 },
  { month:'Apr', farmers:1380, buyers:990 },
  { month:'May', farmers:1650, buyers:1200 },
  { month:'Jun', farmers:1780, buyers:1300 },
]

export default function AdminOverview() {
  const { users, applications, moderationProducts } = useAdminWorkspace()
  const { reports } = useReports()
  const { t } = useLanguage()
  const [message, setMessage] = useState('')
  const totalUsers = 12482 + users.length - initialAdminUsers.length
  const verifiedFarmers = 3648 + applications.filter(application => application.status === 'Approved').length
  const activeListings = 248 + moderationProducts.filter(product => product.status === 'Approved').length
  const pendingFarmers = applications.filter(application => application.status === 'Pending review' || application.status === 'Under review').length
  const pendingProducts = moderationProducts.filter(product => product.status === 'Pending review').length
  const openReports = reports.filter(report => report.status === 'pending' || report.status === 'under_review').length
  const exportReport = () => {
    downloadCsv('agriconnect-platform-report.csv', [
      [t('Metric'), t('Value')],
      [t('Total users'), String(totalUsers)],
      [t('Verified farmers'), String(verifiedFarmers)],
      [t('Active listings'), String(activeListings)],
      [t('Open inquiries'), '1842'],
      [t('Open reports'), String(openReports)],
      [t('Pending farmer verifications'), String(pendingFarmers)],
      [t('Pending product approvals'), String(pendingProducts)],
    ])
    setMessage(t('Platform report downloaded.'))
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div><span className="admin-breadcrumb">{t('OPERATIONS / PLATFORM OVERVIEW')}</span><h1>{t('Platform overview')}</h1><p>{t('A healthy marketplace starts with a connected community.')}</p></div>
        <button className="admin-outline-button admin-export-button" onClick={exportReport}><ArrowDownToLine size={13}/> {t('Export report')}</button>
      </div>
      <section className="admin-metric-grid">
        <article className="admin-metric-card"><span>{t('Total users')}</span><strong>{totalUsers.toLocaleString()}</strong><small>→ 12.4% {t('vs. last month')}</small></article>
        <article className="admin-metric-card"><span>{t('Verified farmers')}</span><strong>{verifiedFarmers.toLocaleString()}</strong><small>→ 12.4% {t('vs. last month')}</small></article>
        <article className="admin-metric-card"><span>{t('Active listings')}</span><strong>{activeListings.toLocaleString()}</strong><small>→ 12.4% {t('vs. last month')}</small></article>
        <article className="admin-metric-card"><span>{t('Open inquiries')}</span><strong>1,842</strong><small>→ 12.4% {t('vs. last month')}</small></article>
      </section>
      <section className="admin-overview-grid">
        <article className="admin-panel admin-growth-panel">
          <div className="admin-panel-heading"><div><h2>{t('Community growth')}</h2><p>{t('New accounts across the platform')}</p></div><select aria-label={t('Community growth period')} defaultValue="6"><option value="6">{t('Last 6 months')}</option><option value="12">{t('Last 12 months')}</option></select></div>
          <div className="admin-growth-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growthData} margin={{ top:8, right:6, left:0, bottom:0 }} barCategoryGap="16%">
                <CartesianGrid vertical={false} stroke="#dfe6df"/>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill:'#69786e', fontSize:10 }}/>
                <YAxis axisLine={false} tickLine={false} tick={{ fill:'#69786e', fontSize:9 }} ticks={[0,500,1000,1500]} domain={[0,1800]} width={45}/>
                <Tooltip cursor={{ fill:'#edf3ed' }} contentStyle={{ border:'1px solid #dfe6df', borderRadius:7, fontSize:11 }}/>
                <Bar dataKey="farmers" name="Farmers" fill="#176047" radius={[4,4,0,0]} maxBarSize={28}/>
                <Bar dataKey="buyers" name="Buyers" fill="#c5d6a5" radius={[4,4,0,0]} maxBarSize={28}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="admin-chart-legend"><span>{t('Farmers')}</span><span>{t('Buyers')}</span></div>
        </article>
        <article className="admin-panel admin-attention-panel">
          <h2>{t('Needs your attention')}</h2><p>{t('Keep the marketplace trusted and fresh.')}</p>
          <div className="admin-attention-row"><div><span>{t('Farmer verifications')}</span><Link to="/admin/farmer-verification">{t('Review applications')} <ArrowRight size={11}/></Link></div><strong>{pendingFarmers}</strong></div>
          <div className="admin-attention-row"><div><span>{t('Product approvals')}</span><Link to="/admin/product-moderation">{t('Review products')} <ArrowRight size={11}/></Link></div><strong>{pendingProducts}</strong></div>
          <div className="admin-attention-row"><div><span>{t('Open reports')}</span><Link to="/admin/reports-safety">{t('Resolve cases')} <ArrowRight size={11}/></Link></div><strong>{String(openReports).padStart(2, '0')}</strong></div>
        </article>
      </section>
      <section className="admin-overview-grid admin-bottom-grid">
        <article className="admin-panel admin-queue-panel">
          <div className="admin-panel-heading"><h2>{t('Latest moderation queue')}</h2><Link to="/admin/product-moderation">{t('View all')} <ArrowRight size={11}/></Link></div>
          <div className="admin-queue-table">
            <div className="admin-queue-row admin-table-heading"><span>{t('ITEM')}</span><span>{t('SUBMITTED BY')}</span><span>{t('TYPE')}</span><span>{t('PRIORITY')}</span></div>
            <div className="admin-queue-row"><strong>Fresh green peppers</strong><span>Emmanuel N.</span><span>{t('Product')}</span><em>{t('Normal')}</em></div>
            <div className="admin-queue-row"><strong>Gicumbi Dairy Farm</strong><span>Claudine M.</span><span>{t('Verification')}</span><em className="high-priority">{t('High')}</em></div>
            <div className="admin-queue-row"><strong>Listing #AG-8291</strong><span>{t('Buyer report')}</span><span>{t('Report')}</span><em className="high-priority">{t('High')}</em></div>
          </div>
        </article>
        <article className="admin-panel admin-activity-panel">
          <h2>{t('Recent activity')}</h2>
          <ul>
            <li><strong>{t('Farmer profile approved')}</strong><span>Gisagara Cooperative · {t('10 min ago')}</span></li>
            <li><strong>{t('Product listing removed')}</strong><span>{t('Duplicate listing')} · {t('28 min ago')}</span></li>
            <li><strong>{t('New admin invited')}</strong><span>{t('Operations team')} · {t('1 hour ago')}</span></li>
            <li><strong>{t('Category updated')}</strong><span>{t('Vegetables')} · {t('2 hours ago')}</span></li>
          </ul>
        </article>
      </section>
      <AdminToast message={message} onClose={() => setMessage('')}/>
    </div>
  )
}
