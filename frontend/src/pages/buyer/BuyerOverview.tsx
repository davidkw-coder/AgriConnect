import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { listBuyerInquiries, listSavedProducts, searchMarketplaceProducts } from '../../api/marketplace'
import type { BuyerPurchaseInquiry } from '../../types/inquiry.types'
import type { MarketplaceProduct } from '../../data/products'
import { useAuth } from '../../auth/useAuth'
import { useLanguage } from '../../i18n/LanguageProvider'

export default function BuyerOverview() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { user } = useAuth()
  const [inquiries, setInquiries] = useState<BuyerPurchaseInquiry[]>([])
  const [savedCount, setSavedCount] = useState(0)
  const [products, setProducts] = useState<MarketplaceProduct[]>([])
  const [freshListings, setFreshListings] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      listBuyerInquiries(controller.signal),
      listSavedProducts(controller.signal),
      searchMarketplaceProducts({ limit: 3, offset: 0 }, controller.signal),
    ]).then(([nextInquiries, saved, marketplace]) => {
      if (controller.signal.aborted) return
      setInquiries(nextInquiries)
      setSavedCount(saved.length)
      setProducts(marketplace.products)
      setFreshListings(marketplace.total)
      setError('')
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load your buyer dashboard.'))
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [])

  const farmerConnections = useMemo(() => new Set(inquiries.map(inquiry => inquiry.farmerName)).size, [inquiries])
  const awaitingReply = inquiries.filter(inquiry => inquiry.status === 'Pending').length
  const activeInquiries = inquiries.filter(inquiry => inquiry.status === 'Pending' || inquiry.status === 'Responded').length
  const acceptedInquiries = inquiries.filter(inquiry => inquiry.status === 'Accepted').length
  const recentInquiries = inquiries.slice(0, 3)
  const stats = [
    ['Active inquiries', activeInquiries, `${awaitingReply} awaiting reply`],
    ['Saved products', savedCount, 'Your saved marketplace products'],
    ['Farmer connections', farmerConnections, 'Farmers you have contacted'],
    ['Accepted inquiries', acceptedInquiries, 'Ready to arrange'],
  ]

  return (
    <div className="page-buyer">
      <div className="buyer-page-heading"><div><div className="buyer-breadcrumb">{t('BUYER WORKSPACE')}</div><h1>{t('Good morning')}, {user?.fullName.split(' ')[0] ?? t('Buyer')}</h1></div><Link className="buyer-primary" to="/products">{t('Browse marketplace')}</Link></div>
      <section className="opportunity-banner"><div><span>{t('FRESH OPPORTUNITIES AWAIT')}</span><h2>{t('Your next great harvest is one connection away.')}</h2><p>{t('Find trusted farmers, compare fresh produce and source with confidence.')}</p></div><div className="opportunity-number"><strong>{freshListings.toLocaleString()}</strong><span>{t('fresh listings')}</span></div></section>
      {error && <p className="auth-error" role="alert">{t(error)}</p>}
      <section className="stats-grid">
        {stats.map(([label, value, note]) => <div className="stat-card" key={label}><span>{t(String(label))}</span><div><strong>{loading ? '—' : Number(value).toLocaleString()}</strong><small>{t(String(note))}</small></div></div>)}
      </section>
      <section className="buyer-card recent-card"><div className="buyer-card-header"><h2>{t('Recent purchase inquiries')}</h2><Link to="/buyer/inquiries">{t('View all inquiries')} <ArrowRight size={11} /></Link></div>
        <div className="buyer-table"><div className="buyer-table-row table-head"><span>{t('PRODUCT / FARMER')}</span><span>{t('QUANTITY')}</span><span>{t('SENT')}</span><span>{t('STATUS')}</span><span></span></div>
          {loading && <p>{t('Loading your inquiries…')}</p>}
          {!loading && recentInquiries.map(inquiry => <div className="buyer-table-row" key={inquiry.id}><div className="table-product"><img src={inquiry.image} alt="" /><div><strong>{inquiry.productName}</strong><small>{inquiry.farmerName}</small></div></div><span>{inquiry.quantity} {inquiry.unit}</span><span>{inquiry.createdAt}</span><span><b className={`status ${inquiry.status.toLowerCase()}`}>{t(inquiry.status)}</b></span><button className="table-action" onClick={() => navigate('/buyer/inquiries')}>{t('View inquiry')} <span>→</span></button></div>)}
          {!loading && !recentInquiries.length && <p>{t('You have not sent any purchase inquiries yet.')}</p>}
        </div>
      </section>
      <section className="picked-section"><h2>{t('Picked for your business')}</h2><div className="picked-grid">{products.map(product => <Link className="picked-card" to={`/products/${product.id}`} key={product.id}><img src={product.image} alt="" /><div><strong>{product.name}</strong><small>{product.price.toLocaleString()} RWF / {product.unit}</small></div><ArrowRight size={14} /></Link>)}</div>{!loading && !products.length && <p>{t('No marketplace products are currently available.')}</p>}</section>
    </div>
  )
}
