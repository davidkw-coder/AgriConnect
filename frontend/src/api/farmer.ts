import { api, resolveAssetUrl } from './client'
import type { InquiryMessage } from './marketplace'
import type { FarmerInquiry, FarmerProduct } from '../types/farmer.types'
import type { FarmProfileData } from '../types/farm.types'

interface ApiFarmerProduct {
  id: number
  name: string
  description: string | null
  categoryId: number
  category: string
  price: number | string
  unitOfMeasurement: string
  availableQuantity: number | string
  availabilityStatus: 'available' | 'unavailable'
  isDraft: boolean
  createdAt: string
  updatedAt: string
  generalLocation: string
  district: string
  imageUrl: string | null
}

interface ApiFarmerInquiry {
  id: number
  productId: number
  productName: string
  buyerName: string
  buyerEmail: string
  buyerPhone: string | null
  requestedQuantity: number | string
  message: string | null
  response?: string
  status: string
  submittedAt: string
  unit: string
}

export interface FarmerCategory {
  id: number
  name: string
}

function mapProduct(product: ApiFarmerProduct): FarmerProduct {
  const quantity = Number(product.availableQuantity)
  return {
    id: String(product.id),
    name: product.name,
    category: product.category,
    categoryId: product.categoryId,
    code: `PRD-${String(product.id).padStart(4, '0')}`,
    price: Number(product.price),
    unit: product.unitOfMeasurement,
    quantity,
    status: product.availabilityStatus === 'available' && quantity > 0 ? 'Active' : 'Out of stock',
    ...(product.isDraft ? { status: 'Draft' as const } : {}),
    updated: new Date(product.updatedAt).toLocaleString(),
    image: resolveAssetUrl(product.imageUrl) || '/images/products/tomatoes.png',
    description: product.description ?? '',
    location: `${product.generalLocation}, ${product.district}`,
    generalLocation: product.generalLocation,
    district: product.district,
    views: 0,
    inquiries: 0,
  }
}

function mapInquiry(inquiry: ApiFarmerInquiry): FarmerInquiry {
  const status: FarmerInquiry['status'] = inquiry.status === 'accepted'
    ? 'Confirmed'
    : inquiry.status === 'rejected'
      ? 'Declined'
      : inquiry.response
        ? 'Replied'
        : 'New'
  return {
    id: String(inquiry.id),
    reference: `INQ-${String(inquiry.id).padStart(6, '0')}`,
    buyer: inquiry.buyerName,
    location: '',
    productId: String(inquiry.productId),
    productName: inquiry.productName,
    quantity: Number(inquiry.requestedQuantity),
    unit: inquiry.unit,
    status,
    received: new Date(inquiry.submittedAt).toLocaleString(),
    message: inquiry.message ?? '',
    response: inquiry.response ?? '',
  }
}

export async function getFarmerProfile(signal?: AbortSignal) {
  const { data } = await api.get<{ data: { profile: {
    fullName: string
    email: string
    phone: string | null
    profilePictureUrl: string | null
    farmDescription: string | null
    coverImageUrl: string | null
    district: string
    generalLocation: string
  } } }>('/farmer/profile', { signal })
  const profile = data.data.profile
  return {
    farmName: `${profile.fullName}'s Farm`,
    farmerName: profile.fullName,
    province: '',
    district: profile.district,
    generalLocation: profile.generalLocation,
    about: profile.farmDescription ?? '',
    phone: profile.phone ?? '',
    email: profile.email,
    showPhoneToVerifiedBuyers: false,
    coverImage: resolveAssetUrl(profile.coverImageUrl) || '',
    profileImage: resolveAssetUrl(profile.profilePictureUrl) || '/images/farmers/marie.jpg',
    verifiedOn: '',
  } satisfies FarmProfileData
}

export async function listFarmerProducts(signal?: AbortSignal) {
  const { data } = await api.get<{ data: { products: ApiFarmerProduct[] } }>('/farmer/products', {
    params: { limit: 100, offset: 0 },
    signal,
  })
  return data.data.products.map(mapProduct)
}

export async function listFarmerInquiries(signal?: AbortSignal) {
  const { data } = await api.get<{ data: { inquiries: ApiFarmerInquiry[] } }>('/farmer/inquiries', {
    params: { limit: 100, offset: 0 },
    signal,
  })
  return data.data.inquiries.map(mapInquiry)
}

export async function listFarmerCategories(signal?: AbortSignal) {
  const { data } = await api.get<{ data: { categories: FarmerCategory[] } }>('/farmer/categories', { signal })
  return data.data.categories
}

export async function saveFarmerProduct(product: FarmerProduct, image?: File) {
  if (!product.categoryId || !product.district || !product.generalLocation) {
    throw new Error('Choose a configured category and farm location before saving this product.')
  }
  const body: Record<string, string | number | boolean> = {
    productName: product.name,
    categoryId: product.categoryId,
    description: product.description,
    price: product.price ?? 0,
    unitOfMeasurement: product.unit,
    quantity: product.quantity,
    availabilityStatus: product.status === 'Out of stock' ? 'unavailable' : 'available',
    isDraft: product.status === 'Draft',
    district: product.district,
    generalLocation: product.generalLocation,
    currency: 'RWF',
  }
  const form = image ? new FormData() : null
  if (form) {
    Object.entries(body).forEach(([key, value]) => form.append(key, String(value)))
    if (image) form.append('image', image)
  }
  const isUpdate = /^\d+$/.test(product.id)
  const url = isUpdate ? `/farmer/products/${product.id}` : '/farmer/products'
  const { data } = isUpdate
    ? await api.put<{ data: { product: ApiFarmerProduct } }>(url, form ?? body)
    : await api.post<{ data: { product: ApiFarmerProduct } }>(url, form ?? body)
  return mapProduct(data.data.product)
}

export async function updateFarmerStock(id: string, quantity: number) {
  await api.patch(`/farmer/products/${encodeURIComponent(id)}/stock`, { quantity })
}

export async function archiveFarmerProduct(id: string) {
  await api.delete(`/farmer/products/${encodeURIComponent(id)}`)
}

export async function respondToFarmerInquiry(id: string, action: 'accepted' | 'declined' | 'message', message?: string) {
  if (action === 'message') {
    await sendFarmerInquiryMessage(id, message ?? '')
    return
  }
  await api.post(`/farmer/inquiries/${encodeURIComponent(id)}/responses`, { action, message })
}

export async function listFarmerInquiryMessages(id: string, signal?: AbortSignal) {
  const { data } = await api.get<{ data: { messages: InquiryMessage[] } }>(
    `/farmer/inquiries/${encodeURIComponent(id)}/messages`,
    { signal },
  )
  return data.data.messages
}

export async function sendFarmerInquiryMessage(id: string, message: string) {
  const { data } = await api.post<{ data: { messages: InquiryMessage[] } }>(
    `/farmer/inquiries/${encodeURIComponent(id)}/messages`,
    { message },
  )
  return data.data.messages
}

export async function updateFarmerProfile(profile: FarmProfileData) {
  await api.patch('/farmer/profile', {
    fullName: profile.farmerName,
    email: profile.email,
    phone: profile.phone,
    district: profile.district,
    generalLocation: profile.generalLocation,
    farmDescription: profile.about,
  })
  return getFarmerProfile()
}

export async function uploadFarmerProfilePicture(file: File) {
  const form = new FormData()
  form.append('image', file)
  await api.put('/farmer/profile/picture', form)
}

export async function uploadFarmerCoverImage(file: File) {
  const form = new FormData()
  form.append('image', file)
  await api.put('/farmer/profile/cover', form)
  return getFarmerProfile()
}

export async function removeFarmerCoverImage() {
  await api.delete('/farmer/profile/cover')
  return getFarmerProfile()
}
