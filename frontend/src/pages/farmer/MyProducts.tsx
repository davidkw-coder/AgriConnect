import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, MoreHorizontal, Search, X } from 'lucide-react'
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace'
import type { FarmerProduct, ProductStatus } from '../../types/farmer.types'
import { useLanguage } from '../../i18n/LanguageProvider'

type Filter = 'All products' | 'Active' | 'Drafts' | 'Out of stock'

export default function MyProducts() {
  const { products, deleteProduct, saveProduct, error } = useFarmerWorkspace()
  const { t } = useLanguage()
  const [filter, setFilter] = useState<Filter>('All products')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [menu, setMenu] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<FarmerProduct | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [page, setPage] = useState(0)
  const navigate = useNavigate()
  const activeCount = products.filter(item => item.status === 'Active' || item.status === 'Low stock').length
  const filtered = useMemo(() => products.filter(product => {
    const textMatch = `${product.name} ${product.code} ${product.category}`.toLowerCase().includes(search.toLowerCase())
    const categoryMatch = category === 'All categories' || product.category === category
    const statusMatch = filter === 'All products' || (filter === 'Active' && (product.status === 'Active' || product.status === 'Low stock')) || (filter === 'Drafts' && product.status === 'Draft') || (filter === 'Out of stock' && product.status === 'Out of stock')
    return textMatch && categoryMatch && statusMatch
  }), [category, filter, products, search])
  const visible = filtered.slice(page * 6, page * 6 + 6)
  const toggleAvailability = async (product: FarmerProduct) => {
    const status: ProductStatus = product.status === 'Out of stock' ? 'Active' : 'Out of stock'
    try {
      await saveProduct({ ...product, status, quantity: status === 'Out of stock' ? 0 : Math.max(product.quantity, 1) })
      setMenu(null)
    } catch { /* The workspace context exposes the request error. */ }
  }
  return <div className="farmer-page">
    <div className="farmer-page-heading"><div><span className="farmer-breadcrumb">{t('FARMER / WORKSPACE')}</span><h1>{t('My products')}</h1><p>{t('Manage your harvest, prices and availability in one place.')}</p></div><Link className="farmer-primary" to="/farmer/products/add">+ {t('Add a product')}</Link></div>
    {error&&<p className="farmer-field-error" role="alert">{t(error)}</p>}
    <section className="farmer-product-controls">
      <div className="farmer-product-tabs">{(['All products','Active','Drafts','Out of stock'] as Filter[]).map((name,index)=><button onClick={()=>{setFilter(name);setPage(0)}} className={filter===name?'active':''} key={name}>{t(name)} <span>{index===0?products.length:index===1?activeCount:index===2?products.filter(item=>item.status==='Draft').length:products.filter(item=>item.status==='Out of stock').length}</span></button>)}</div>
      <label className="farmer-product-search"><Search size={12}/><input value={search} onChange={event=>{setSearch(event.target.value);setPage(0)}} placeholder={t('Search your products...')}/></label>
      <label className="farmer-filter"><select value={category} onChange={event=>{setCategory(event.target.value);setPage(0)}}><option>{t('All categories')}</option><option>Vegetables</option><option>Fruits</option><option>{t('Tubers')}</option><option>{t('Grains & pulses')}</option></select><ChevronDown size={10}/></label>
    </section>
    <section className="farmer-card farmer-products-card">
      {visible.length ? <div className="farmer-products-table">
        <div className="farmer-products-row product-heading"><span>{t('PRODUCT')}</span><span>{t('PRICE / UNIT')}</span><span>{t('AVAILABLE')}</span><span>{t('STATUS')}</span><span>{t('LAST UPDATED')}</span><span></span></div>
        {visible.map(product=><div className="farmer-products-row" key={product.id}><div className="farmer-product-name"><img src={product.image} alt={product.name}/><div><strong>{product.name}</strong><small>{t(product.category)} · {product.code}</small></div></div><span>{product.price===null?t('Not set'):`RWF ${product.price.toLocaleString()} / ${product.unit}`}</span><span>{product.quantity?`${product.quantity.toLocaleString()} ${product.unit}`:'–'}</span><span><b className={`farmer-status ${product.status.toLowerCase().replaceAll(' ','-')}`}>{t(product.status)}</b></span><span className="product-updated">{t(product.updated)}</span><div className="farmer-product-action"><button aria-label={`${t('Actions for')} ${product.name}`} onClick={()=>setMenu(menu===product.id?null:product.id)}><MoreHorizontal size={15}/></button>{menu===product.id&&<div className="farmer-action-menu"><button onClick={()=>{setMenu(null);navigate(`/farmer/products/add?edit=${product.id}`)}}>{t('Edit product')}</button><button onClick={()=>toggleAvailability(product)}>{t(product.status==='Out of stock'?'Mark available':'Mark out of stock')}</button><button className="danger" onClick={()=>{setDeleting(product);setMenu(null)}}>{t('Delete listing')}</button></div>}</div></div>)}
      </div> : <div className="farmer-empty"><h2>{t('No products found')}</h2><p>{t('Try changing your search or filters, or add your first listing.')}</p><Link className="farmer-primary" to="/farmer/products/add">{t('Add a product')}</Link></div>}
      <footer className="farmer-products-footer"><span>{t('Showing')} {filtered.length ? page*6+1 : 0}–{Math.min((page+1)*6,filtered.length)} {t('of')} {filtered.length} {t('products')}</span><div><button disabled={page===0} onClick={()=>setPage(Math.max(page-1,0))}>← {t('Previous')}</button><button className="page-number">{page+1}</button><button disabled={(page+1)*6>=filtered.length} onClick={()=>setPage(page+1)}>{t('Next')} →</button></div></footer>
    </section>
    <aside className="farmer-listing-tip"><div><strong>{t('Good listings sell better.')}</strong><p>{t('Add clear photos and keep your harvest availability current to attract more buyers.')}</p></div><button onClick={()=>setGuideOpen(true)}>{t('Listing guide')} →</button></aside>
    {deleting&&<div className="farmer-modal-backdrop"><div className="farmer-modal"><button className="farmer-modal-close" onClick={()=>setDeleting(null)} aria-label={t('Close')}><X size={17}/></button><h2>{t('Archive this listing?')}</h2><p>{t('This product will be hidden from your active listings. Existing inquiry history is preserved.')}</p><div className="farmer-modal-actions"><button className="farmer-secondary" onClick={()=>setDeleting(null)}>{t('Cancel')}</button><button className="farmer-danger-button" onClick={async()=>{try{await deleteProduct(deleting.id);setDeleting(null)}catch{ /* The workspace context exposes the request error. */ }}}>{t('Archive product')}</button></div></div></div>}
    {guideOpen&&<div className="farmer-modal-backdrop"><div className="farmer-modal"><button className="farmer-modal-close" onClick={()=>setGuideOpen(false)} aria-label={t('Close')}><X size={17}/></button><h2>{t('Make your listing stand out')}</h2><p>{t('Use a clear photo of your harvest, include the available quantity and minimum order, and keep your price and pickup details current.')}</p><button className="farmer-primary" onClick={()=>setGuideOpen(false)}>{t('Got it')}</button></div></div>}
  </div>
}
