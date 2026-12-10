import { useState } from 'react'
import { Heart, ChevronDown, ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../i18n/LanguageProvider'

const initialProducts = [
  { id: 'fresh-tomatoes', name: 'Fresh tomatoes', farmer: 'Marie Uwase', price: '800 RWF / kg', location: 'Nyagatare, Eastern Province', image: '/images/products/tomatoes.png' },
  { id: 'hass-avocados', name: 'Hass avocados', farmer: 'Kigali Growers Cooperative', price: '1,500 RWF / kg', location: 'Rulindo, Northern Province', image: '/images/products/avocados.png' },
  { id: 'irish-potatoes', name: 'Irish potatoes', farmer: 'Musanze Harvest', price: '600 RWF / kg', location: 'Musanze, Northern Province', image: '/images/products/potatoes.png' },
]

export default function SavedProducts() {
  const { t } = useLanguage()
  const [saved, setSaved] = useState(initialProducts)
  const [sort, setSort] = useState('Recently saved')
  const navigate = useNavigate()
  const sorted = [...saved].sort((a, b) => sort === 'Price: low to high' ? parseInt(a.price) - parseInt(b.price) : sort === 'Name' ? a.name.localeCompare(b.name) : 0)
  return (
    <div className="page-buyer">
      <div className="buyer-page-heading"><div><h1>{t('Your saved products')}</h1><p>{t("Keep your favourites close. Compare, reconnect and source when you're ready.")}</p></div><Link className="buyer-primary" to="/products">{t('Explore products')} <span>→</span></Link></div>
      <div className="saved-controls"><span className="active-filter">{t('All saved')} ({saved.length}) <ChevronDown size={12} /></span><select value={sort} onChange={event => setSort(event.target.value)}><option>{t('Recently saved first')}</option><option>{t('Name')}</option><option>{t('Price: low to high')}</option></select></div>
      <section className="saved-grid">{sorted.map(product => <article className="saved-product-card" key={product.id}><div className="saved-image"><span>✓ {t('Verified farmer')}</span><button aria-label={`${t('Unsave')} ${product.name}`} onClick={() => setSaved(saved.filter(item => item.id !== product.id))}><Heart size={16} fill="currentColor" /></button><img src={product.image} alt={product.name} /></div><div className="saved-card-body"><h2>{product.name}</h2><small>{product.farmer}</small><strong>{product.price}</strong><p>{t('In stock')} <span>•</span> {t('Wholesale available')}</p></div></article>)}</section>
      {saved.length > 0 && <div className="price-update"><div><strong>{t('A fresher price on your favourites')}</strong><p>{t('Marie updated fresh tomatoes to 800 RWF / kg. Reach out before this harvest is sold.')}</p></div><button onClick={() => navigate('/products/fresh-tomatoes')}>{t('Send inquiry')} <ArrowRight size={12} /></button></div>}
      <section className="connected-section"><h2>{t("From farmers you've connected with")}</h2><div className="farmer-mini-grid">{[
        ['Marie Uwase','Nyagatare','12','marie-uwase','/images/farmers/marie-uwase.png'],
        ['Kigali Growers Cooperative','Rulindo','8','eric-niyonzima','/images/farmers/eric.jpg'],
        ['Musanze Harvest','Musanze','16','musanze','/images/farmers/jean.jpg'],
      ].map(([name,place,count,id,image]) => <Link className="farmer-mini-card" to={`/farmers/${id}`} key={name}><img src={image} alt="" /><div className="farmer-mini-name"><strong>{name}</strong><small>✓ {t('Verified farmer')}</small></div><div className="farmer-mini-footer"><span>{place} &nbsp; • &nbsp; {count} {t('active products')}</span><b>{t('View')} →</b></div></Link>)}</div></section>
    </div>
  )
}
