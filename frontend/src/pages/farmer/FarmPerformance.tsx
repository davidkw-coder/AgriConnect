import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, ChevronDown } from 'lucide-react'
import { performanceData } from '../../data/farmerWorkspace'
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace'
import { useLanguage } from '../../i18n/LanguageProvider'

export default function FarmPerformance() {
  const { t } = useLanguage()
  const [period, setPeriod] = useState('Last 30 days')
  const [metric, setMetric] = useState<'Product views'|'Inquiries'>('Product views')
  const { products } = useFarmerWorkspace()
  const scale = period === 'Last 7 days' ? .28 : period === 'Last 90 days' ? 2.6 : period === 'This year' ? 8.7 : 1
  const chartData = useMemo(()=>performanceData.map(point=>({...point,views:Math.round(point.views*scale),inquiries:Math.round(point.inquiries*scale)})),[scale])
  const exportReport = () => {
    const rows = [[t('Product'),t('Views'),t('Inquiries'),t('Conversion'),t('Trend')],...products.slice(0,3).map((product,index)=>[product.name,String(product.views),String(product.inquiries),`${(product.inquiries/product.views*100||0).toFixed(2)}%`,['↑ 24.6%','↑ 18.2%','↑ 9.4%'][index]])]
    const url = URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\n')],{type:'text/csv'}))
    const link=document.createElement('a');link.href=url;link.download='farm-performance.csv';link.click();URL.revokeObjectURL(url)
  }
  const bestProducts = products.filter(product=>product.views>0).sort((a,b)=>b.views-a.views).slice(0,3)
  return <div className="farmer-page">
    <div className="farmer-page-heading"><div><span className="farmer-breadcrumb">{t('FARMER / WORKSPACE')}</span><h1>{t('Farm performance')}</h1><p>{t('See what’s working. Plan your next season with confidence.')}</p></div><button className="farmer-secondary export-report" onClick={exportReport}>{t('Export report')} <Download size={12}/></button></div>
    <section className="farmer-period-bar"><span>{t('PERFORMANCE PERIOD')}</span><label><select value={period} onChange={event=>setPeriod(event.target.value)}><option value="Last 30 days">{t('Last 30 days')}</option><option value="Last 7 days">{t('Last 7 days')}</option><option value="Last 90 days">{t('Last 90 days')}</option><option value="This year">{t('This year')}</option></select><ChevronDown size={10}/></label><span className="period-dates">{period==='Last 7 days'?'14 Jun – 20 Jun 2025':period==='This year'?'1 Jan – 20 Jun 2025':'21 May – 20 Jun 2025'}</span></section>
    <section className="farmer-performance-stats">
      {[['Product views','2,486','↑ 18.4%'],['Purchase inquiries','42','↑ 16.7%'],['Inquiry response rate','96%','↑ 4.0%'],['Average response time','1.4 hrs','↓ 35 min']].map(([label,value,delta])=><article className="farmer-performance-stat" key={label}><span>{t(label)}</span><strong>{period==='Last 7 days'&&label==='Product views'?'696':value}</strong><small>{delta}</small></article>)}
    </section>
    <section className="farmer-performance-charts">
      <article className="farmer-card performance-chart-card"><div className="farmer-card-title"><h2>{t('Discovery & engagement')}</h2><div className="chart-switcher">{(['Product views','Inquiries'] as const).map(name=><button className={metric===name?'active':''} onClick={()=>setMetric(name)} key={name}>{t(name)}</button>)}</div></div><div className="performance-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{top:8,right:8,left:-15,bottom:0}}><CartesianGrid vertical={false} stroke="#e6ebe7"/><XAxis dataKey="week" tickLine={false} axisLine={false} tick={{fontSize:8,fill:'#77827b'}}/><YAxis tickLine={false} axisLine={false} tick={{fontSize:8,fill:'#77827b'}}/><Tooltip/><Bar dataKey="views" fill={metric==='Product views'?'#176047':'#c6dbc3'} radius={[3,3,0,0]}/><Bar dataKey="inquiries" fill={metric==='Inquiries'?'#176047':'#c6dbc3'} radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div></article>
      <article className="farmer-card buyer-interest-card"><h2>{t('What buyers are looking for')}</h2>{[['Vegetables','48%'],['Fruits','27%'],['Tubers','18%'],['Grains & pulses','7%']].map(([label,value])=><div className="interest-row" key={label}><div><span>{t(label)}</span><b>{value}</b></div><i><span style={{width:value}}/></i></div>)}</article>
    </section>
    <section className="farmer-card top-products-card"><h2>{t('Your top-performing products')}</h2><div className="farmer-performance-table"><div className="performance-table-row table-labels"><span>{t('PRODUCT')}</span><span>{t('VIEWS')}</span><span>{t('INQUIRIES')}</span><span>{t('CONVERSION')}</span><span>{t('TREND')}</span></div>{bestProducts.map((product,index)=><div className="performance-table-row" key={product.id}><strong>{product.name}</strong><span>{product.views.toLocaleString()}</span><span>{product.inquiries}</span><span>{(product.inquiries/product.views*100).toFixed(2)}%</span><b>{['↑ 24.6%','↑ 18.2%','↑ 9.4%'][index]}</b></div>)}</div></section>
  </div>
}
