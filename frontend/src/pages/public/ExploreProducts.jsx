import { useEffect, useMemo, useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import ProductCard from '../../components/products/ProductCard';
import { listMarketplaceCategories, searchMarketplaceProducts } from '../../api/marketplace';
import { getApiErrorMessage } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function ExploreProducts() {
  const { t } = useLanguage();
  const [search,setSearch] = useState('');
  const [category,setCategory] = useState('');
  const [district,setDistrict] = useState('');
  const [inStock,setInStock] = useState(false);
  const [page,setPage] = useState(1);
  const [products,setProducts] = useState([]);
  const [categories,setCategories] = useState([]);
  const [total,setTotal] = useState(0);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    listMarketplaceCategories(controller.signal)
      .then(setCategories)
      .catch(requestError => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load product categories.'));
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      searchMarketplaceProducts({ search:search.trim() || undefined, district:district || undefined, limit:100 }, controller.signal)
        .then(result => {
          setProducts(result.products);
          setTotal(result.total);
        })
        .catch(requestError => {
          if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load products.'));
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, search ? 250 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search, district]);
  const filtered = useMemo(() => products.filter(p =>
    (!search || p.name.toLowerCase().includes(search.toLowerCase())) &&
    (!category || String(p.categoryId) === category) &&
    (!district || p.district === district) &&
    (!inStock || p.availability === 'In stock')
  ),[products,search,category,district,inStock]);
  const reset = () => {setSearch('');setCategory('');setDistrict('');setInStock(false);setPage(1)};
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  return (
    <div className="explore-page container">
      <h1>{t('Find fresh. Buy local.')}</h1>
      <div className="search-row">
        <label className="search-box"><Search size={16}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder={t('Search tomatoes, avocados, farmers...')}/></label>
        <button className="search-button">{t('Search products')}</button><button className="map-button">{t('Map view')}</button>
      </div>
      <div className="explore-layout">
        <aside className="filters-panel">
          <div className="filter-heading"><h2>{t('Filters')}</h2><button onClick={reset}>{t('Reset')}</button></div>
          <fieldset><legend>{t('Category')}</legend>{categories.map(item=> <label key={item.id}><input type="checkbox" checked={category===String(item.id)} onChange={()=>{setCategory(category===String(item.id)?'':String(item.id));setPage(1)}} /><span>{t(item.name)}</span></label>)}</fieldset>
          <fieldset><legend>{t('Location')}</legend><label className="select-wrap"><select value={district} onChange={e=>{setDistrict(e.target.value);setPage(1)}}><option value="">{t('All districts')}</option>{[...new Set(products.map(p=>p.district))].sort().map(d=><option key={d}>{d}</option>)}</select><ChevronDown size={14}/></label></fieldset>
          <fieldset><legend>{t('Price range / kg')}</legend><div className="price-range"><span/><span/></div><div className="price-labels"><span>0 RWF</span><span>10,000 RWF</span></div></fieldset>
          <fieldset><legend>{t('Availability')}</legend><label><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)} /><span>{t('In stock only')}</span></label></fieldset>
        </aside>
        <section className="listing-area">
          <div className="listing-heading"><div><strong>{filtered.length} {t('products')}</strong><p>{t('Fresh produce from farmers across Rwanda')}</p></div><button className="sort-button">{t('Sort: Recommended')} <ChevronDown size={14}/></button></div>
          {error && <p className="auth-error" role="alert">{t(error)}</p>}
          {loading ? <p>{t('Loading available produce…')}</p> : visible.length ? <div className="explore-grid">{visible.map(p=><ProductCard key={p.id} product={p}/>)}</div> : !error && <div className="empty-state"><h3>{t('No products found')}</h3><p>{t('Try changing or clearing your filters.')}</p><button onClick={reset}>{t('Clear filters')}</button></div>}
          <div className="pagination"><span>{t('Showing')} {filtered.length ? (page - 1) * pageSize + 1 : 0}-{Math.min(page * pageSize, filtered.length)} {t('of')} {filtered.length} {t('loaded products')} ({total} {t('total')})</span><div><button disabled={page<=1} onClick={()=>setPage(value=>Math.max(1,value-1))}>‹</button>{Array.from({length:Math.min(pageCount,5)},(_,index)=><button key={index} onClick={()=>setPage(index+1)} className={index+1===page?'active':''}>{index+1}</button>)}<button disabled={page>=pageCount} onClick={()=>setPage(value=>Math.min(pageCount,value+1))}>›</button></div></div>
        </section>
      </div>
    </div>
  );
}
