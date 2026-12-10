import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { closeBuyerInquiry, getBuyerInquiry, listBuyerInquiries } from '../../api/marketplace'
import { getApiErrorMessage } from '../../api/client'
import type { BuyerPurchaseInquiry } from '../../types/inquiry.types'
import { useLanguage } from '../../i18n/LanguageProvider'

type InquiryTab = 'All' | 'Pending' | 'Responded' | 'Accepted' | 'Declined' | 'Closed'

export default function PurchaseInquiries() {
  const { t } = useLanguage()
  const [buyerInquiries, setBuyerInquiries] = useState<BuyerPurchaseInquiry[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<BuyerPurchaseInquiry | null>(null)
  const [loadedDetailId, setLoadedDetailId] = useState<string | null>(null)
  const [tab, setTab] = useState<InquiryTab>('All')
  const [loading, setLoading] = useState(true)
  const detailLoading = Boolean(selectedId) && loadedDetailId !== selectedId
  const [error, setError] = useState('')
  const [closing, setClosing] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    listBuyerInquiries(controller.signal)
      .then(items => {
        setBuyerInquiries(items)
        setSelectedId(current => current ?? items[0]?.id ?? null)
      })
      .catch(requestError => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load your inquiries.'))
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!selectedId) {
      return
    }
    const controller = new AbortController()
    getBuyerInquiry(selectedId, controller.signal)
      .then(setSelectedDetail)
      .catch(requestError => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load inquiry details.'))
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedDetailId(selectedId) })
    return () => controller.abort()
  }, [selectedId])

  const visible = tab === 'All' ? buyerInquiries : buyerInquiries.filter(item => item.status === tab)
  const selected = selectedDetail?.id === selectedId
    ? selectedDetail
    : buyerInquiries.find(item => item.id === selectedId)

  const closeSelectedInquiry = async () => {
    if (!selected || selected.status === 'Closed' || closing) return
    setClosing(true)
    setError('')
    try {
      await closeBuyerInquiry(selected.id)
      const updated = await listBuyerInquiries()
      setBuyerInquiries(updated)
      const detail = await getBuyerInquiry(selected.id)
      setSelectedDetail(detail)
      setLoadedDetailId(selected.id)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not close this inquiry.'))
    } finally {
      setClosing(false)
    }
  }

  return (
    <div className="page-buyer">
      <div className="buyer-page-heading"><div><h1>{t('Your purchase inquiries')}</h1><p>{t('Track every conversation, from first interest to the next harvest.')}</p></div><button className="buyer-primary" onClick={() => navigate('/products')}>{t('New inquiry')} <span>→</span></button></div>
      <div className="inquiry-tabs">{(['All','Pending','Responded','Accepted','Declined','Closed'] as InquiryTab[]).map(name => <button className={tab === name ? 'active' : ''} onClick={() => setTab(name)} key={name}>{name === 'All' ? t('All inquiries') : t(name)} ({name === 'All' ? buyerInquiries.length : buyerInquiries.filter(item => item.status === name).length})</button>)}</div>
      {error && <p className="auth-error" role="alert">{t(error)}</p>}
      {loading ? <p>{t('Loading your inquiries…')}</p> : !buyerInquiries.length ? <section className="buyer-card"><p>{t('You have not sent any purchase inquiries yet.')}</p><button className="buyer-primary" onClick={() => navigate('/products')}>{t('Browse products')}</button></section> : <>
        <section className="buyer-card inquiry-table-card"><div className="buyer-card-header"><h2>{t('Recent purchase inquiries')}</h2><span>{buyerInquiries.length} {t('inquiries')}</span></div><div className="buyer-table">
          <div className="buyer-table-row table-head"><span>{t('PRODUCT / FARMER')}</span><span>{t('QUANTITY')}</span><span>{t('SENT')}</span><span>{t('STATUS')}</span><span></span></div>
          {visible.map(item => <div className="buyer-table-row" key={item.id}><div className="table-product"><img src={item.image} alt="" /><div><strong>{item.productName}</strong><small>{item.farmerName}</small></div></div><span>{item.quantity} {item.unit}</span><span>{item.createdAt}</span><span><b className={`status ${item.status.toLowerCase()}`}>{t(item.status)}</b></span><button className="table-action" onClick={() => setSelectedId(item.id)}>{t('View inquiry')} <span>→</span></button></div>)}
          {!visible.length && <p>{t('No inquiries in this status.')}</p>}
        </div></section>
        {selected && <section className="buyer-card inquiry-detail"><div className="inquiry-detail-heading"><div><h2>{t('Inquiry')} #{selected.reference}</h2><p>{selected.quantity} {selected.unit} {t('of')} {selected.productName} · {selected.farmerName}</p></div><b className={`status ${selected.status.toLowerCase()}`}>{t(selected.status)}</b></div>
          <div className="farmer-response"><strong>{selected.farmerName} · {selected.createdAt}</strong><p>{detailLoading ? t('Loading response…') : selected.response || t('Your inquiry is pending a response from the farmer.')}</p></div>
          <div className="inquiry-detail-actions"><div><button className="buyer-primary" onClick={() => navigate('/buyer/messages')}>{t('Continue conversation')} <span>→</span></button><button className="outline-button" disabled={closing || selected.status === 'Closed'} onClick={() => void closeSelectedInquiry()}>{closing ? t('Closing…') : selected.status === 'Closed' ? t('Inquiry closed') : t('Close inquiry')}</button></div><span>{t('Sent')} {selected.createdAt} · {t('Preferred pickup')}: {selected.preferredDate}</span></div>
        </section>}
      </>}
    </div>
  )
}
