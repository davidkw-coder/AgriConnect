import { Link } from 'react-router-dom'
import { useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { overviewViews } from '../../data/farmerWorkspace'
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace'
import { useLanguage } from '../../i18n/LanguageProvider'

export default function FarmerOverview() {
  const { products, inquiries } = useFarmerWorkspace()
  const { t } = useLanguage()
  const [week, setWeek] = useState<'This week' | 'Last week'>('This week')
  const recent = inquiries.slice(0, 3)
  const chartData = week === 'This week' ? overviewViews : overviewViews.map((item, index) => ({ ...item, views: [185, 265, 230, 380, 345, 560, 480][index] }))
  const activeProducts = products.filter(product => product.status === 'Active' || product.status === 'Low stock').length
  return <div className="farmer-page">
    <div className="farmer-page-heading"><div><span className="farmer-breadcrumb">{t('FARMER / WORKSPACE')}</span><h1>{t('Muraho, Marie')}</h1><p>{t('Here’s what’s growing in your business today.')}</p></div><Link className="farmer-primary" to="/farmer/products/add">+ {t('Add a product')}</Link></div>
    <section className="farmer-overview-stats">
      {[
        ['Active products', String(activeProducts).padStart(2, '0'), '+2 this month'],
        ['New inquiries', String(inquiries.filter(item => item.status === 'New').length).padStart(2, '0'), '3 awaiting your response'],
        ['Product views', '2,486', '↑ 18.4% vs last month'],
        ['Confirmed sales', 'RWF 1.24m', '↑ 12.6% vs last month'],
      ].map(([label, value, note]) => <article className="farmer-stat" key={label}><span>{t(label)}</span><strong>{value}</strong><small>{t(note)}</small></article>)}
    </section>
    <section className="farmer-overview-middle">
      <article className="farmer-card views-card"><div className="farmer-card-title"><div><h2>{t('Your farm is getting noticed')}</h2><p>{t('Product views over the last 7 days')}</p></div><button onClick={()=>setWeek(week==='This week'?'Last week':'This week')}>{t(week)} <ChevronDown size={10}/></button></div>
        <div className="overview-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}><CartesianGrid vertical={false} stroke="#e6ebe7"/><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 8, fill: '#77827b' }}/><YAxis domain={[0,600]} ticks={[0,200,400,600]} tickLine={false} axisLine={false} tick={{ fontSize: 8, fill: '#77827b' }}/><Tooltip/><Bar dataKey="views" fill="#b9d1b8" radius={[4,4,0,0]} activeBar={{ fill:'#176047' }}/></BarChart></ResponsiveContainer></div>
      </article>
      <aside className="farmer-stock-prompt"><span>{t('KEEP YOUR SHOP FRESH')}</span><h2>{t('A little attention.')}<br/>{t('A bigger harvest.')}</h2><p>{t('2 products are running low. Keep stock up to date so buyers can plan with you.')}</p><Link to="/farmer/products">{t('Update stock')} <ArrowRight size={12}/></Link></aside>
    </section>
    <section className="farmer-card latest-inquiries-card"><div className="farmer-card-title"><h2>{t('Latest inquiries')}</h2><Link to="/farmer/inquiries">{t('View all inquiries')} <ArrowRight size={11}/></Link></div>
      <div className="farmer-table overview-inquiry-table"><div className="farmer-table-row table-labels"><span>{t('BUYER / PRODUCT')}</span><span>{t('QUANTITY')}</span><span>{t('RECEIVED')}</span><span>{t('STATUS')}</span><span>{t('ACTION')}</span></div>
        {recent.map(inquiry=><Link className="farmer-table-row" to="/farmer/inquiries" key={inquiry.id}><span className="farmer-buyer-product"><strong>{inquiry.buyer}</strong><small>{inquiry.productName}</small></span><span>{inquiry.quantity} {inquiry.unit}</span><span>{inquiry.received.replace(',','')}</span><span><b className={`farmer-status ${inquiry.status.toLowerCase()}`}>{t(inquiry.status)}</b></span><b className="farmer-row-action">{t(inquiry.status==='New'?'Reply':'View')} <ArrowRight size={10}/></b></Link>)}
      </div>
    </section>
  </div>
}
