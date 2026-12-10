import { useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import Header from '../../components/layout/Header';
import ProductCard from '../../components/products/ProductCard';
import { farmers } from '../../data/farmers';
import { products } from '../../data/products';
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function FarmerStorefront() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { farmProfile } = useFarmerWorkspace();
  const baseFarmer = farmers.find(item => item.id === id);
  const farmer = baseFarmer?.id === 'marie-uwase' ? {
    ...baseFarmer,
    name: farmProfile.farmerName,
    location: `${farmProfile.district}, ${farmProfile.province}`,
    description: farmProfile.about,
    profileImage: farmProfile.profileImage,
    bannerImage: farmProfile.coverImage,
  } : baseFarmer;
  const [tab,setTab] = useState('products');
  const [message,setMessage] = useState(false);
  if (!farmer) return <><Header/><main className="container farmer-not-found"><h1>{t('Farmer not found')}</h1><Link to="/products">{t('Back to products')}</Link></main></>;
  const farmerProducts = products.filter(product => farmer.productIds.includes(product.id));
  return (
    <>
      <Header />
      <main className="farmer-storefront container">
        <div className="farmer-banner">{farmer.bannerImage&&<img src={farmer.bannerImage} alt="Rwandan farmland" />}</div>
        <section className="farmer-profile-card">
          {farmer.profileImage&&<img className="farmer-avatar" src={farmer.profileImage} alt={farmer.name} />}
          <div className="farmer-profile-copy">
            <div className="farmer-name-row"><h1>{farmer.name}</h1>{farmer.verified&&<span><BadgeCheck size={11}/> {t('Verified farmer')}</span>}</div>
            <p>{farmer.location} · {t('Growing with AgriConnect since')} {farmer.memberSince}</p>
            <small>{farmer.description}</small>
          </div>
          <div className="farmer-message"><button onClick={()=>setMessage(true)}>{t('Message farmer')}</button><span>{t('Usually replies within 2 hours')}</span></div>
        </section>
        <nav className="farmer-tabs">
          <button className={tab==='products'?'active':''} onClick={()=>setTab('products')}>{t('Products')} (12)</button>
          <button className={tab==='about'?'active':''} onClick={()=>setTab('about')}>{t('About the farm')}</button>
          <button className={tab==='reviews'?'active':''} onClick={()=>setTab('reviews')}>{t('Reviews')} (24)</button>
        </nav>
        {tab==='products'&&<>
          <div className="farmer-harvest-heading"><h2>{t("This week's harvest")}</h2><span>{t('Available for wholesale & local pickup')}</span></div>
          <div className="farmer-product-grid">{farmerProducts.map(product=><ProductCard key={product.id} product={product}/>)}</div>
        </>}
        {tab==='about'&&<section className="farmer-about"><h2>{t('About')} {farmer.name}</h2><p>{farmer.description} {t('The farm is based in')} {farmer.location} {t('and specializes in fresh, locally grown produce.')}</p></section>}
        {tab==='reviews'&&<section className="farmer-about"><h2>{t('Buyer reviews')}</h2><p>{t('Buyers have rated this farmer 4.9 out of 5 based on product quality, communication and reliable pickup.')}</p></section>}
        <section className="farmer-stats"><div><strong>{t('12 active products')}</strong></div><div><strong>{t('4.9 / 5 buyer rating')}</strong></div><div><strong>{t('98% response rate')}</strong></div><div><strong>{t('Locally grown in Rwanda')}</strong></div></section>
      </main>
      {message&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setMessage(false)}><div className="inquiry-modal"><button className="modal-close" onClick={()=>setMessage(false)}>×</button><h2>{t('Message')} {farmer.name}</h2><textarea placeholder={t('Ask about quantity, pickup or delivery')} /><button className="message-submit" onClick={()=>setMessage(false)}>{t('Send message')}</button></div></div>}
    </>
  );
}
