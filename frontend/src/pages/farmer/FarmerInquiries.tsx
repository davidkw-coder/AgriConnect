import { useMemo, useState } from 'react'
import { Search, ChevronDown, Check, X } from 'lucide-react'
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace'
import type { FarmerInquiry, InquiryStatus } from '../../types/farmer.types'
import { useLanguage } from '../../i18n/LanguageProvider'

type InquiryFilter = 'All inquiries' | InquiryStatus
const filters: InquiryFilter[] = ['All inquiries', 'New', 'Replied', 'Confirmed']

export default function FarmerInquiries() {
  const { inquiries, products, setInquiryStatus, error } = useFarmerWorkspace()
  const { t } = useLanguage()
  const [filter, setFilter] = useState<InquiryFilter>('All inquiries')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(inquiries[0]?.id ?? '')
  const [reply, setReply] = useState('')
  const [sentMessage, setSentMessage] = useState('')
  const [page, setPage] = useState(0)
  const [filterMenu, setFilterMenu] = useState(false)
  const filtered = useMemo(() => inquiries.filter(item => {
    const matchesStatus = filter === 'All inquiries' || item.status === filter
    const matchesSearch = `${item.buyer} ${item.productName} ${item.reference}`.toLowerCase().includes(search.toLowerCase())
    return matchesStatus && matchesSearch
  }), [filter, inquiries, search])
  const selected: FarmerInquiry | undefined = filtered.find(item => item.id === selectedId) ?? filtered[0]
  const product = selected ? products.find(item => item.id === selected.productId) : undefined
  const pageItems = filtered.slice(page * 6, page * 6 + 6)
  const changeStatus = async (status: InquiryStatus) => {
    if (!selected) return
    try { await setInquiryStatus(selected.id, status) } catch { /* The workspace context exposes the request error. */ }
  }
  const sendReply = async () => {
    if (!selected || !reply.trim()) return
    try {
      await setInquiryStatus(selected.id, 'Replied', reply.trim())
      setSentMessage(t('Your reply has been sent.'))
      setReply('')
      window.setTimeout(() => setSentMessage(''), 2400)
    } catch { /* The workspace context exposes the request error. */ }
  }
  return <div className="farmer-page">
    <div className="farmer-page-heading farmer-inquiry-heading"><div><span className="farmer-breadcrumb">{t('FARMER / WORKSPACE')}</span><h1>{t('Purchase inquiries')}</h1><p>{t('Turn fresh interest into lasting buyer relationships.')}</p></div><b className="awaiting-badge">{inquiries.filter(item=>item.status==='New').length} {t('awaiting response')}</b></div>
    {error&&<p className="farmer-field-error" role="alert">{t(error)}</p>}
    <section className="farmer-inquiry-controls"><div className="farmer-inquiry-tabs">{filters.map(name=><button className={filter===name?'active':''} onClick={()=>{setFilter(name);setPage(0)}} key={name}>{t(name)} <span>{name==='All inquiries'?inquiries.length:inquiries.filter(item=>item.status===name).length}</span></button>)}</div><label className="farmer-inquiry-search"><Search size={12}/><input value={search} onChange={event=>{setSearch(event.target.value);setPage(0)}} placeholder={t('Search inquiries...')}/></label><div className="inquiry-filter-wrap"><button className="farmer-inquiry-filter" onClick={()=>setFilterMenu(!filterMenu)}>{t('Filter')} <ChevronDown size={10}/></button>{filterMenu&&<div className="farmer-inquiry-filter-menu">{filters.map(name=><button key={name} onClick={()=>{setFilter(name);setPage(0);setFilterMenu(false)}}>{t(name)}</button>)}</div>}</div></section>
    <div className="farmer-inquiries-layout">
      <section className="farmer-card inquiry-list-card"><div className="farmer-inquiry-list-head"><h2>{t('Recent inquiries')}</h2><p>{t('Sorted by most recent')}</p></div><div className="farmer-inquiry-list">
        {pageItems.map(item=><button className={`farmer-inquiry-item ${selected?.id===item.id?'selected':''}`} onClick={()=>{setSelectedId(item.id);setReply('')}} key={item.id}><span><strong>{item.buyer}</strong><small>{item.productName} · {item.quantity} {item.unit}</small><time>{item.received}</time></span><b className={`farmer-status ${item.status.toLowerCase()}`}>{t(item.status)}</b></button>)}
        {!pageItems.length&&<div className="farmer-empty-inquiries">{t('No inquiries match this filter.')}</div>}
      </div><footer className="farmer-inquiry-list-footer"><span>{t('Showing')} {pageItems.length? page*6+1:0}–{Math.min(page*6+pageItems.length,filtered.length)} {t('of')} {filtered.length} {t('inquiries')}</span><div><button disabled={page===0} onClick={()=>setPage(Math.max(page-1,0))}>← {t('Previous')}</button>{Array.from({length:Math.min(Math.ceil(filtered.length/6),3)},(_,index)=><button className={page===index?'current':''} onClick={()=>setPage(index)} key={index}>{index+1}</button>)}<button disabled={(page+1)*6>=filtered.length} onClick={()=>setPage(Math.min(page+1,Math.ceil(filtered.length/6)-1))}>{t('Next')} →</button></div></footer></section>
      {selected&&<section className="farmer-card inquiry-detail-card">
        <div className="inquiry-detail-top"><span>{t('INQUIRY')} #{selected.reference}</span><b className={`farmer-status ${selected.status.toLowerCase()}`}>{t(selected.status)}</b></div>
        <h2>{selected.buyer}</h2><p className="buyer-location">{selected.location} · {t('Wholesale buyer')}</p>
        <div className="inquiry-product-summary"><img src={product?.image??'/images/products/tomatoes.png'} alt={selected.productName}/><div><strong>{selected.productName}</strong><small>{selected.quantity} {selected.unit} × RWF {product?.price?.toLocaleString()??'800'}</small></div></div>
        <div className="inquiry-value"><span>{t('Estimated value')}</span><strong>RWF {(selected.quantity*(product?.price??800)).toLocaleString()}</strong></div>
        <div className="buyer-message-block"><span>{t('BUYER’S MESSAGE')}</span><p>{selected.message}</p><small>{t('Received')} {selected.received}</small></div>
        <label className="farmer-reply-label" htmlFor="farmer-reply">{t('Your reply')}</label><textarea id="farmer-reply" value={reply} onChange={event=>setReply(event.target.value)} placeholder={selected.response||t('Write a reply to the buyer...')}/>
        {sentMessage&&<p className="farmer-reply-success"><Check size={12}/>{sentMessage}</p>}
        <div className="farmer-inquiry-actions">{selected.status==='New'&&<><button className="farmer-secondary" onClick={()=>changeStatus('Declined')}><X size={12}/> {t('Decline')}</button><button className="farmer-secondary" onClick={()=>changeStatus('Confirmed')}><Check size={12}/> {t('Confirm order')}</button></>}<button className="farmer-primary send-reply" onClick={sendReply}>{t('Send reply')} <span>→</span></button></div>
        <p className="farmer-inquiry-safety">{t('Only share payment details after confirming terms.')}</p>
      </section>}
    </div>
  </div>
}
