import { useEffect, useState } from 'react';
import { Link,useLocation,useNavigate,useParams } from 'react-router-dom';
import { Heart,BadgeCheck } from 'lucide-react';
import { getMarketplaceProduct, listSavedProducts, removeMarketplaceProduct, saveMarketplaceProduct } from '../../api/marketplace';
import { getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../auth/useAuth';
import { useLanguage } from '../../i18n/LanguageProvider';

export default function ProductDetail() {
  const { t } = useLanguage();
  const {id}=useParams();
  const navigate=useNavigate();
  const location=useLocation();
  const {user}=useAuth();
  const [product,setProduct]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [activeImage,setActiveImage]=useState('');
  const [saved,setSaved]=useState(false);
  const [saving,setSaving]=useState(false);
  const [saveError,setSaveError]=useState('');
  useEffect(()=>{
    if(!id){setLoading(false);return}
    const controller=new AbortController();
    setLoading(true);
    setError('');
    getMarketplaceProduct(id,controller.signal)
      .then(result=>{setProduct(result);setActiveImage(result.image)})
      .catch(requestError=>{if(!controller.signal.aborted)setError(getApiErrorMessage(requestError,'Could not load this product.'))})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
    return ()=>controller.abort();
  },[id]);
  useEffect(()=>{
    if(user?.role!=='BUYER'||!id)return;
    const controller=new AbortController();
    listSavedProducts(controller.signal)
      .then(items=>{if(!controller.signal.aborted)setSaved(items.some(item=>item.product.id===id))})
      .catch(requestError=>{if(!controller.signal.aborted)setSaveError(getApiErrorMessage(requestError,'Could not load saved products.'))});
    return ()=>controller.abort();
  },[id,user?.id,user?.role]);
  const toggleSaved=async()=>{
    if(user?.role!=='BUYER'){
      if(!user){navigate('/login',{state:{from:{pathname:location.pathname},message:'Sign in as a buyer to save products.'}});return}
      setSaveError('Only buyer accounts can save products.');
      return;
    }
    if(!product||saving)return;
    setSaving(true);
    setSaveError('');
    try{
      if(saved){await removeMarketplaceProduct(product.id);setSaved(false)}
      else{await saveMarketplaceProduct(product.id);setSaved(true)}
    }catch(requestError){setSaveError(getApiErrorMessage(requestError,'Could not update saved products.'))}
    finally{setSaving(false)}
  };
  if(loading)return <div className="detail-page container"><p>{t('Loading product…')}</p></div>;
  if(!product)return <div className="detail-page container"><h1>{t('Product unavailable')}</h1><p>{t(error||'This product is no longer available.')}</p><Link to="/products">{t('Browse products')}</Link></div>;
  const images=product.gallery||[product.image];
  return (
    <div className="detail-page container">
      <nav className="breadcrumbs"><Link to="/">{t('Marketplace')}</Link><span>/</span><Link to="/products">{t(product.category||'Vegetables')}</Link><span>/</span><b>{product.name}</b></nav>
      <div className="detail-layout">
        <section className="gallery"><div className="main-detail-image"><img src={activeImage} alt={product.name}/></div><div className="thumbnail-row">{images.map((image,i)=><button key={i} className={activeImage===image?'active':''} onClick={()=>setActiveImage(image)}><img src={image} alt={`${product.name} view ${i+1}`}/></button>)}</div></section>
        <section className="product-summary">
          <span className="verified-badge"><BadgeCheck size={12}/> {t('Local farmer')}</span><h1>{product.name}</h1><p className="tagline">{t('Farm-fresh, ripe and ready for your business.')}</p>
          <div className="detail-price"><strong>{product.price.toLocaleString('en-US')} RWF</strong><span>{t('per kilogram')}</span></div><span className="detail-stock">{t('In stock')} · {product.quantity.toLocaleString('en-US')} {product.unit} {t('available')}</span>
          <div className="detail-facts"><div><span>{t('LOCATION')}</span><strong>{product.location}</strong></div><div><span>{t('MINIMUM ORDER')}</span><strong>{product.minimumOrder} kg</strong></div></div>
          <h2>{t('Interested in this harvest?')}</h2><p className="inquiry-copy">{t('Send an inquiry to discuss quantity, pickup and pricing.')}</p>
          <div className="detail-actions"><button className="primary-action" onClick={()=>navigate('/buyer/inquiries/new',{state:{productId:product.id,backgroundLocation:location}})}>{t('Send purchase inquiry')} <span>→</span></button><button className="save-action" onClick={()=>void toggleSaved()} disabled={saving}><Heart size={14} fill={saved&&user?.role==='BUYER'?'currentColor':'none'}/> {saving?t('Saving…'):saved&&user?.role==='BUYER'?t('Saved'):t('Save')}</button></div>{saveError&&<p className="auth-error" role="alert">{t(saveError)}</p>}<small className="inquiry-note">{t('No payment is required to send an inquiry.')}</small>
          <aside className="farmer-card"><img src={product.farmer.image} alt={product.farmer.name}/><div><h3>{product.farmer.name}</h3><p><BadgeCheck size={12}/> {t('Active AgriConnect farmer')}</p><span>{t('Growing fresh produce with care in')} {product.farmer.location.split(',')[0]}.</span><Link to="/products">{t('View farmer profile')} <b>→</b></Link></div></aside>
        </section>
      </div>
      <section className="about-product"><h2>{t('About this product')}</h2><p>{product.description}</p><div><div><span>{t('HARVEST')}</span><strong>{product.harvest}</strong></div><div><span>{t('QUALITY')}</span><strong>{product.quality}</strong></div><div><span>{t('COLLECTION')}</span><strong>{t('Farm pickup available')}</strong></div></div></section>
      <div className="connection-note"><strong>{t('A fresh connection, made safely.')}</strong><p>{t('Agree on price, transport and payment directly with the farmer. Never share your password or verification codes.')}</p></div>
    </div>
  );
}
