import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, PackageCheck, MapPin, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductCard from '../../components/products/ProductCard';
import { searchMarketplaceProducts } from '../../api/marketplace';
import { getApiErrorMessage } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function Marketplace() {
  const { t } = useLanguage();
  const categories = ['All products','Vegetables','Fruits','Grains & cereals','Beans & pulses','Roots & tubers'];
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    searchMarketplaceProducts({ limit: 4 }, controller.signal)
      .then(result => setProducts(result.products))
      .catch(requestError => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load marketplace products.'));
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  return (
    <div className="marketplace-page">
      <section className="marketplace-hero container">
        <div className="hero-main"><img src="/images/banners/hero-farmer.png" alt="Farmer carrying fresh vegetables" /></div>
        <div className="hero-side"><img src="/images/banners/farm-worker.jpg" alt="Farm workers harvesting crops" /></div>
      </section>
      <section className="category-bar container">
        {categories.map((category, index) => <button className={index === 0 ? 'active' : ''} key={category}>{t(category)}</button>)}
      </section>
      <section className="featured-section container">
        <div className="section-heading"><h2>{t('Fresh picks, straight from the farm')}</h2><Link to="/products">{t('View all products')} <ArrowRight size={13} /></Link></div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {loading ? <p>{t('Loading available produce…')}</p> : products.length
          ? <div className="featured-grid">{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
          : !error && <p>{t('No products are currently available.')}</p>}
      </section>
      <section className="trust-strip container">
        <div><BadgeCheck size={14} /><span>{t('Verified farmers')}</span></div>
        <div><PackageCheck size={14} /><span>{t('Direct farmer connections')}</span></div>
        <div><MapPin size={14} /><span>{t('All 30 districts')}</span></div>
        <div><WalletCards size={14} /><span>{t('RWF Transparent pricing')}</span></div>
      </section>
    </div>
  );
}
