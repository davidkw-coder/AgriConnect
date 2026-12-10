import { useEffect, useMemo, useState } from 'react'
import { Heart, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { listSavedProducts, removeMarketplaceProduct } from '../../api/marketplace'
import type { MarketplaceProduct } from '../../data/products'
import { useLanguage } from '../../i18n/LanguageProvider'

interface SavedProduct {
  product: MarketplaceProduct
  savedAt: string
}

export default function SavedProducts() {
  const { t } = useLanguage()
  const [saved, setSaved] = useState<SavedProduct[]>([])
  const [sort, setSort] = useState('recent')
  const [loading, setLoading] = useState(true)
  const [removingId, setRemovingId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    listSavedProducts(controller.signal).then(setSaved).catch(requestError => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load saved products.'))
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [])

  const sorted = useMemo(() => [...saved].sort((a, b) => {
    if (sort === 'price') return a.product.price - b.product.price
    if (sort === 'name') return a.product.name.localeCompare(b.product.name)
    return new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
  }), [saved, sort])

  const unsave = async (id: string) => {
    setRemovingId(id)
    setError('')
    try {
      await removeMarketplaceProduct(id)
      setSaved(items => items.filter(item => item.product.id !== id))
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not remove this saved product.'))
    } finally {
      setRemovingId('')
    }
  }

  return (
    <div className="page-buyer">
      <div className="buyer-page-heading">
        <div><h1>{t('Your saved products')}</h1><p>{t("Keep your favourites close. Compare, reconnect and source when you're ready.")}</p></div>
        <Link className="buyer-primary" to="/products">{t('Explore products')} <span>→</span></Link>
      </div>
      <div className="saved-controls">
        <span className="active-filter">{t('All saved')} ({saved.length}) <ChevronDown size={12} /></span>
        <select value={sort} onChange={event => setSort(event.target.value)}>
          <option value="recent">{t('Recently saved first')}</option>
          <option value="name">{t('Name')}</option>
          <option value="price">{t('Price: low to high')}</option>
        </select>
      </div>
      {error && <p className="auth-error" role="alert">{t(error)}</p>}
      {loading ? <p>{t('Loading saved products…')}</p> : !saved.length ? (
        <section className="buyer-card"><p>{t('You have not saved any products yet.')}</p><Link className="buyer-primary" to="/products">{t('Explore products')}</Link></section>
      ) : (
        <section className="saved-grid">
          {sorted.map(({ product, savedAt }) => (
            <article className="saved-product-card" key={product.id}>
              <div className="saved-image">
                <span>{product.availability === 'In stock' ? t('In stock') : t('Out of stock')}</span>
                <button aria-label={`${t('Unsave')} ${product.name}`} disabled={removingId === product.id} onClick={() => void unsave(product.id)}>
                  <Heart size={16} fill="currentColor" />
                </button>
                <Link to={`/products/${product.id}`}><img src={product.image} alt={product.name} /></Link>
              </div>
              <div className="saved-card-body">
                <h2><Link to={`/products/${product.id}`}>{product.name}</Link></h2>
                <small>{product.farmer.name}</small>
                <strong>{product.price.toLocaleString()} RWF / {product.unit}</strong>
                <p>{product.location}</p>
                <small>{t('Saved')} {new Date(savedAt).toLocaleDateString()}</small>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
