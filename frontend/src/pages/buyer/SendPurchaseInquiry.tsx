import { useEffect, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BadgeCheck, X } from 'lucide-react'
import { createBuyerInquiry, getMarketplaceProduct } from '../../api/marketplace'
import { getApiErrorMessage } from '../../api/client'
import type { MarketplaceProduct } from '../../data/products'
import { useAuth } from '../../auth/useAuth'
import type { BuyerPurchaseInquiry } from '../../types/inquiry.types'
import { useLanguage } from '../../i18n/LanguageProvider'

const inquirySchema = z.object({
  quantity:z.string().trim().min(1, 'Enter a quantity.').refine(value => /^\d+(?:\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) && Number(value) > 0, 'Enter a positive quantity with at most 2 decimal places.'),
  preferredDate:z.string().min(1, 'Choose a preferred pickup date.'),
  message:z.string().trim().min(3, 'Write a short message to the farmer.').max(1000, 'Keep your message under 1,000 characters.'),
})
type InquiryFormValues = z.infer<typeof inquirySchema>
const defaultMessage = "Muraho Marie! I'd like to source 200 kg of tomatoes for our restaurant. Is Sunday morning pickup possible?"
const dateLabel = (value: string) => {
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
}
const translateInquiryError = (message: string, t: (text: string) => string) => {
  const minimumOrder = message.match(/^Minimum order is (.+)\.$/)
  if (minimumOrder) return `${t('Minimum order is')} ${minimumOrder[1]}.`
  const stockAmount = message.match(/^Only (.+) are available\.$/)
  if (stockAmount) return `${t('Only')} ${stockAmount[1]} ${t('are available')}.`
  return t(message)
}

export default function SendPurchaseInquiry() {
  const { t } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const routeState = location.state as { productId?:string; backgroundLocation?:unknown } | null
  const productId = routeState?.productId
  const [loadedProduct, setLoadedProduct] = useState<{ id:string; product:MarketplaceProduct } | null>(null)
  const [settledProductId, setSettledProductId] = useState<string | null>(null)
  const product = loadedProduct && loadedProduct.id === productId ? loadedProduct.product : null
  const loadingProduct = Boolean(productId) && settledProductId !== productId
  const [requestError, setRequestError] = useState('')
  const [submittedInquiry, setSubmittedInquiry] = useState<BuyerPurchaseInquiry | null>(null)
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!productId) return
    const controller = new AbortController()
    getMarketplaceProduct(productId, controller.signal)
      .then(nextProduct => {
        setLoadedProduct({ id:productId, product:nextProduct })
        setRequestError('')
      })
      .catch(error => { if (!controller.signal.aborted) setRequestError(getApiErrorMessage(error, 'Could not load this product.')) })
      .finally(() => { if (!controller.signal.aborted) setSettledProductId(productId) })
    return () => controller.abort()
  }, [productId])
  const formDefaults: InquiryFormValues = {
    quantity:String(Math.min(200, product?.quantity ?? 200)),
    preferredDate:'',
    message:product?.id === 'fresh-tomatoes' ? defaultMessage : `Muraho ${product?.farmer.name.split(' ')[0] ?? 'there'}! I'm interested in ${product?.name ?? 'this product'}. Could you confirm availability and a suitable pickup time?`,
  }
  const formSchema = inquirySchema.superRefine((values, context) => {
    if (!product) return
    const requestedQuantity = Number(values.quantity)
    if (requestedQuantity < product.minimumOrder) context.addIssue({ code:'custom', path:['quantity'], message:`Minimum order is ${product.minimumOrder} ${product.unit}.` })
    if (requestedQuantity > product.quantity) context.addIssue({ code:'custom', path:['quantity'], message:`Only ${product.quantity.toLocaleString('en-US')} ${product.unit} are available.` })
  })
  const { register, handleSubmit, control, reset, formState:{ errors, isDirty } } = useForm<InquiryFormValues>({
    resolver:zodResolver(formSchema),
    defaultValues:formDefaults,
  })
  useEffect(() => {
    if (product) reset({
      quantity:String(Math.min(200, product.quantity)),
      preferredDate:'',
      message:product.id === 'fresh-tomatoes' ? defaultMessage : `Muraho ${product.farmer.name.split(' ')[0]}! I'm interested in ${product.name}. Could you confirm availability and a suitable pickup time?`,
    })
  }, [product, reset])
  const quantity = useWatch({ control, name:'quantity' })
  const quantityNumber = Number(quantity)
  const estimatedTotal = product && Number.isFinite(quantityNumber) ? quantityNumber * product.price : 0
  const hasBackground = Boolean(routeState?.backgroundLocation)

  if (loadingProduct) return <InquiryOverlay onClose={() => navigate('/products')}><p>{t('Loading product…')}</p></InquiryOverlay>
  if (!product) {
    return <InquiryOverlay onClose={() => navigate('/products')}><div className="purchase-inquiry-missing"><h1>{t('Product unavailable')}</h1><p>{t(requestError || (!productId ? 'Choose a product from the marketplace before starting an inquiry.' : 'This product could not be found. Browse the marketplace to choose another harvest.'))}</p><button className="inquiry-submit-button" onClick={() => navigate('/products')}>{t('Explore products')}</button></div></InquiryOverlay>
  }

  const closeForm = () => {
    if (isDirty && !window.confirm(t('Discard your changes to this inquiry?'))) return
    if (hasBackground) navigate(-1)
    else navigate(`/products/${product.id}`)
  }

  const submitInquiry = async (values: InquiryFormValues) => {
    const requestedQuantity = Number(values.quantity)
    const message = `${values.message.trim()}\nPreferred pickup date: ${dateLabel(values.preferredDate)}.`
    setRequestError('')
    setSubmitting(true)
    try {
      const created = await createBuyerInquiry(product.id, requestedQuantity, message)
      setSubmittedInquiry({
        id:String(created.inquiryId),
        reference:`INQ-${String(created.inquiryId).padStart(6, '0')}`,
        buyerName:user?.fullName ?? 'Buyer',
        buyerLocation:'',
        farmerName:product.farmer.name,
        productId:product.id,
        productName:product.name,
        image:product.image,
        unitPrice:product.price,
        quantity:requestedQuantity,
        unit:product.unit,
        preferredDate:dateLabel(values.preferredDate),
        message,
        response:'',
        status:'Pending',
        createdAt:new Date().toLocaleString(),
        sharePhone:false,
      })
    } catch (error) {
      setRequestError(getApiErrorMessage(error, 'Could not send this inquiry. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <InquiryOverlay onClose={closeForm}>
      {submittedInquiry ? <section className="purchase-inquiry-success" aria-labelledby="inquiry-success-heading">
        <div className="inquiry-success-icon"><BadgeCheck size={25}/></div><h1 id="inquiry-success-heading">{t('Inquiry sent')}</h1>
        <p>{t('Your message has been sent to')} {submittedInquiry.farmerName}. {t('This is an inquiry, not a confirmed order.')}</p>
        <div className="inquiry-reference"><span>{t('INQUIRY REFERENCE')}</span><strong>{submittedInquiry.reference}</strong><small>{submittedInquiry.quantity} {submittedInquiry.unit} · {submittedInquiry.productName}</small></div>
        <button className="inquiry-submit-button" onClick={() => navigate('/buyer/inquiries')}>{t('View my inquiries')} <span>→</span></button>
        <button className="inquiry-marketplace-link" onClick={() => navigate('/')}>{t('Return to marketplace')}</button>
      </section> : <form className="purchase-inquiry-form" onSubmit={handleSubmit(submitInquiry)} noValidate>
        <button type="button" className="purchase-inquiry-close" aria-label={t('Close inquiry form')} onClick={closeForm}><X size={15}/></button>
        <header><h1>{t('Send a purchase inquiry')}</h1><p>{t('Connect directly with')} {product.farmer.name.split(' ')[0]} {t('to arrange your purchase.')}</p></header>
        <div className="inquiry-product-summary"><img src={product.image} alt={product.name}/><div><strong>{product.name}</strong><span>{product.price.toLocaleString('en-US')} RWF / {product.unit} · {product.farmer.name}</span></div></div>
        <div className="inquiry-fields-row">
          <label className="inquiry-field">{t('Quantity')} ({product.unit})<input type="number" min={product.minimumOrder} max={product.quantity} step="1" {...register('quantity')} aria-invalid={Boolean(errors.quantity)}/>{errors.quantity ? <small className="inquiry-field-error">{translateInquiryError(errors.quantity.message ?? '', t)}</small> : <small>{t('Minimum order')}: {product.minimumOrder} {product.unit}</small>}</label>
          <label className="inquiry-field">{t('Preferred pickup date')}<input type="date" {...register('preferredDate')} aria-invalid={Boolean(errors.preferredDate)}/>{errors.preferredDate && <small className="inquiry-field-error">{translateInquiryError(errors.preferredDate.message ?? '', t)}</small>}</label>
        </div>
        <label className="inquiry-field inquiry-message-field">{t('Message to farmer')}<textarea maxLength={1000} {...register('message')} aria-invalid={Boolean(errors.message)}/>{errors.message && <small className="inquiry-field-error">{translateInquiryError(errors.message.message ?? '', t)}</small>}</label>
        <div className="inquiry-estimate"><span>{t('Estimated total')}</span><strong>{Math.max(0, estimatedTotal).toLocaleString('en-US')} RWF</strong></div>
        <p className="inquiry-disclaimer">{t('Final price and transport arrangements are agreed with the farmer.')}<br/>{t('Sending an inquiry does not reserve stock or require payment.')}</p>
        {requestError&&<p className="inquiry-field-error" role="alert">{t(requestError)}</p>}
        <footer className="inquiry-form-footer"><button type="button" className="inquiry-cancel-button" onClick={closeForm}>{t('Cancel')}</button><button type="submit" className="inquiry-submit-button" disabled={submitting}>{submitting?t('Sending…'):t('Send inquiry')} <span>→</span></button></footer>
      </form>}
    </InquiryOverlay>
  )
}

function InquiryOverlay({ children, onClose }: { children:ReactNode; onClose:() => void }) {
  const { t } = useLanguage()
  return <div className="purchase-inquiry-overlay" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><div className="purchase-inquiry-dialog" role="dialog" aria-modal="true" aria-label={t('Purchase inquiry')}>{children}</div></div>
}
