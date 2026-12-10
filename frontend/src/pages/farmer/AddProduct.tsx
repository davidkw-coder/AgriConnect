import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, ImagePlus, X } from 'lucide-react'
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace'
import type { FarmerProduct } from '../../types/farmer.types'
import { useLanguage } from '../../i18n/LanguageProvider'

const productSchema = z.object({
  name: z.string().trim().min(2, 'Enter a product name.'),
  category: z.string().min(1, 'Choose a category.'),
  variety: z.string(),
  description: z.string().trim().min(10, 'Add a short product description.'),
  price: z.string().refine(value => Number(value) > 0, 'Enter a price greater than zero.'),
  unit: z.string().min(1, 'Choose a price unit.'),
  quantity: z.string().refine(value => value.trim().length > 0 && Number(value) >= 0, 'Enter a valid available stock amount.'),
  minimumOrder: z.string(),
  availableFrom: z.string(),
  location: z.string().trim().min(2, 'Enter a farm location.'),
})
type ProductFormValues = z.infer<typeof productSchema>
type ProductPhoto = { id: string; url: string; local: boolean; file?: File }
const initialForm: ProductFormValues = {
  name: 'Fresh tomatoes', category: 'Vegetables', variety: 'Roma tomatoes',
  description: 'Freshly harvested, hand-picked Roma tomatoes from our Nyagatare farm.',
  price: '800', unit: 'Kilogram (kg)', quantity: '450', minimumOrder: '20 kg',
  availableFrom: '14 Jun 2026', location: 'Nyagatare, Eastern Province',
}

export default function AddProduct() {
  const { products, categories, farmProfile, saveProduct, error } = useFarmerWorkspace()
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const editProduct = products.find(product => product.id === params.get('edit'))
  const [photos, setPhotos] = useState<ProductPhoto[]>([{ id: 'cover', url: editProduct?.image ?? '/images/products/tomatoes.png', local: false }])
  const localPhotoUrls = useRef<string[]>([])
  const [photoError, setPhotoError] = useState('')
  const [photoChanged, setPhotoChanged] = useState(false)
  const [savedMessage, setSavedMessage] = useState('')
  const [pickup, setPickup] = useState(true)
  const [delivery, setDelivery] = useState(false)
  const navigate = useNavigate()
  const { register, handleSubmit, reset, setValue, formState: { errors, isDirty } } = useForm<ProductFormValues>({ resolver: zodResolver(productSchema), defaultValues: initialForm })

  useEffect(() => {
    if (editProduct) {
      const categoryName = categories.find(category => category.id === editProduct.categoryId)?.name ?? editProduct.category
      reset({
        ...initialForm,
        name: editProduct.name,
        category: categoryName,
        description: editProduct.description,
        price: editProduct.price?.toString() ?? '',
        unit: editProduct.unit === 'kg' ? 'Kilogram (kg)' : editProduct.unit,
        quantity: editProduct.quantity.toString(),
        location: editProduct.location,
      })
      setPhotos([{ id: 'cover', url: editProduct.image, local: false }])
    } else if (farmProfile.generalLocation && farmProfile.district) {
      setValue('location', `${farmProfile.generalLocation}, ${farmProfile.district}`, { shouldDirty: false })
    }
  }, [categories, editProduct, farmProfile.district, farmProfile.generalLocation, reset, setValue])

  useEffect(() => () => localPhotoUrls.current.forEach(url => URL.revokeObjectURL(url)), [])

  const handleFiles = (files: FileList | null) => {
    if (!files) return
    setPhotoError('')
    setPhotoChanged(true)
    const accepted: ProductPhoto[] = []
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) { setPhotoError('Choose an image file.'); return }
      if (file.size > 5 * 1024 * 1024) { setPhotoError('Each photo must be smaller than 5 MB.'); return }
      if (photos.length + accepted.length >= 1) { setPhotoError('Only one cover image can be uploaded.'); return }
      const url = URL.createObjectURL(file)
      localPhotoUrls.current.push(url)
      accepted.push({ id: `${file.name}-${Date.now()}-${accepted.length}`, url, local: true, file })
    })
    setPhotos(current => {
      const withoutPlaceholder = current.length === 1 && current[0].id === 'cover' && accepted.length ? [] : current
      return [...withoutPlaceholder, ...accepted]
    })
  }
  const removePhoto = (id: string) => {
    setPhotoChanged(true)
    setPhotos(current => {
      const photo = current.find(item => item.id === id)
      if (photo?.local) {
        URL.revokeObjectURL(photo.url)
        localPhotoUrls.current = localPhotoUrls.current.filter(url => url !== photo.url)
      }
      return current.filter(item => item.id !== id)
    })
  }
  const save = async (values: ProductFormValues, status: 'Active' | 'Draft') => {
    if (status === 'Draft') {
      setPhotoError('Draft listings are not supported by the backend yet. Publish the product when it is ready.')
      return
    }
    const category = categories.find(item => item.name === values.category)
    if (!category) {
      setPhotoError('Choose a product category available in the backend.')
      return
    }
    const locationParts = values.location.split(',').map(part => part.trim()).filter(Boolean)
    const generalLocation = locationParts.length > 1 ? locationParts[0] : farmProfile.generalLocation
    const district = locationParts.length > 1 ? locationParts.slice(1).join(', ') : farmProfile.district
    if (!generalLocation || !district) {
      setPhotoError('Enter the configured village and district as “Village, District”.')
      return
    }
    const product: FarmerProduct = {
      id: editProduct?.id ?? `prd-${Date.now()}`,
      name: values.name,
      category: category.name,
      categoryId: category.id,
      code: editProduct?.code ?? `PRD-${String(products.length + 1).padStart(3, '0')}`,
      price: Number(values.price),
      unit: values.unit.includes('kg') ? 'kg' : values.unit.toLowerCase(),
      quantity: Number(values.quantity),
      status: Number(values.quantity) === 0 ? 'Out of stock' : 'Active',
      updated: 'Just now',
      image: photos[0]?.url ?? '/images/products/tomatoes.png',
      description: values.description,
      location: `${generalLocation}, ${district}`,
      generalLocation,
      district,
      views: editProduct?.views ?? 0,
      inquiries: editProduct?.inquiries ?? 0,
    }
    try {
      await saveProduct(product, photos[0]?.file)
      setSavedMessage('Product saved successfully.')
      window.setTimeout(() => navigate('/farmer/products'), 650)
    } catch (saveError) {
      setPhotoError(saveError instanceof Error ? saveError.message : 'Could not save product.')
    }
  }
  const cancel = () => {
    if ((isDirty || photoChanged) && !window.confirm(t('Discard your unsaved product changes?'))) return
    navigate('/farmer/products')
  }
  const field = (name: keyof ProductFormValues) => errors[name]?.message
  const input = (name: keyof ProductFormValues, label: string, type = 'text') => <label className="farmer-form-field"><span>{t(label)}</span><input type={type} {...register(name)}/>{field(name) && <small className="farmer-field-error">{t(field(name) ?? '')}</small>}</label>
  return <div className="farmer-page farmer-add-page">
    <div className="farmer-page-heading"><div><span className="farmer-breadcrumb">{t('FARMER / WORKSPACE')}</span><h1>{editProduct ? t('Edit product') : t('Add a product')}</h1><p>{t('Give buyers the details they need to buy with confidence.')}</p></div><div className="farmer-form-actions"><button className="farmer-secondary" onClick={()=>handleSubmit(values=>save(values,'Draft'))()}>{t('Save draft')}</button><button className="farmer-primary" onClick={()=>handleSubmit(values=>save(values,'Active'))()}>{editProduct?t('Save changes'):t('Publish product')}</button></div></div>
    {savedMessage&&<div className="farmer-save-message"><Check size={14}/>{t(savedMessage)}</div>}
    {error&&<p className="farmer-field-error" role="alert">{t(error)}</p>}
    <form className="farmer-add-layout" onSubmit={event=>event.preventDefault()}>
      <div className="farmer-form-main">
        <section className="farmer-card product-form-section"><h2><span>01</span> {t('Product details')}</h2>{input('name','Product name *')}<div className="farmer-form-two">{<label className="farmer-form-field"><span>{t('Category *')}</span><select {...register('category')}><option value="">{t('Choose category')}</option>{categories.map(category=><option key={category.id} value={category.name}>{t(category.name)}</option>)}</select>{field('category')&&<small className="farmer-field-error">{t(field('category') ?? '')}</small>}</label>}{input('variety','Variety')}</div><label className="farmer-form-field"><span>{t('Description *')}</span><textarea rows={2} {...register('description')}/>{field('description')&&<small className="farmer-field-error">{t(field('description') ?? '')}</small>}</label></section>
        <section className="farmer-card product-photos-section"><h2><span>02</span> {t('Product photo')}</h2><p>{t('JPEG, PNG, or WebP under 5 MB. One cover image is supported.')}</p><div className="farmer-photo-uploader">{photos.map(photo=><div className="farmer-photo-preview" key={photo.id}><img src={photo.url} alt={t('Product preview')}/><button type="button" onClick={()=>removePhoto(photo.id)} aria-label={t('Remove photo')}><X size={12}/></button>{(photo.id==='cover'||photos[0].id===photo.id)&&<small>{t('Cover photo')}</small>}</div>)}{photos.length<1&&<label className="farmer-photo-drop" onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();handleFiles(event.dataTransfer.files)}}><ImagePlus size={16}/><strong>+ {t('Add product photo')}</strong><span>{t('Choose a file or drag it here')}</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>{handleFiles(event.target.files);event.target.value=''}}/></label>}</div>{photoError&&<small className="farmer-field-error">{t(photoError)}</small>}</section>
        <section className="farmer-card product-pricing-section"><h2><span>03</span> {t('Pricing & availability')}</h2><div className="farmer-form-three">{input('price','Price (RWF) *','number')}<label className="farmer-form-field"><span>{t('Unit *')}</span><select {...register('unit')}><option value="Kilogram (kg)">{t('Kilogram (kg)')}</option><option value="Ton">{t('Ton')}</option><option value="Piece">{t('Piece')}</option><option value="Crate">{t('Crate')}</option><option value="Bag">{t('Bag')}</option><option value="Litre">{t('Litre')}</option></select>{field('unit')&&<small className="farmer-field-error">{t(field('unit') ?? '')}</small>}</label>{input('quantity','Available stock *','number')}</div><div className="farmer-form-two">{input('minimumOrder','Minimum order')}{input('availableFrom','Available from')}</div>{field('quantity')&&<small className="farmer-field-error">{t(field('quantity') ?? '')}</small>}</section>
        <button type="button" className="farmer-cancel-link" onClick={cancel}>{t('Cancel')}</button>
      </div>
      <aside className="farmer-form-side">
        <section className="farmer-card publish-checklist"><h2>{t('Ready for the marketplace?')}</h2><p>{t('A complete listing helps the right buyers find your harvest.')}</p><div><Check size={13}/> {t('Product details added')}</div><div><Check size={13}/> {t('At least 1 clear photo')}</div><div><Check size={13}/> {t('Price and stock updated')}</div><div className="pending-check">○ &nbsp; {t('Review before publishing')}</div><small>{t('Visible to all buyers after approval')}</small></section>
        <section className="farmer-card pickup-card"><h2>{t('Pickup & delivery')}</h2><label className="farmer-form-field"><span>{t('Farm location')}</span><input {...register('location')}/>{field('location')&&<small className="farmer-field-error">{t(field('location') ?? '')}</small>}</label><label className="farmer-checkbox"><input type="checkbox" checked={pickup} onChange={event=>setPickup(event.target.checked)}/> {t('Pickup at farm')}</label><label className="farmer-checkbox"><input type="checkbox" checked={delivery} onChange={event=>setDelivery(event.target.checked)}/> {t('Delivery available')}</label></section>
        <section className="farmer-harvest-note"><h2>{t('Your harvest. Your price.')}</h2><p>{t('You’re always in control. Update your price, stock or availability whenever your harvest changes.')}</p><button type="button">{t('View listing guidelines')} →</button></section>
      </aside>
    </form>
  </div>
}
