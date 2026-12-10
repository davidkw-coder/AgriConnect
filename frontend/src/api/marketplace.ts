import { api, resolveAssetUrl } from './client'
import type { MarketplaceProduct } from '../data/products'
import type { BuyerPurchaseInquiry, BuyerInquiryStatus } from '../types/inquiry.types'

interface ApiProduct {
  id: number
  name: string
  description: string | null
  category: string
  price: number | string
  unitOfMeasurement: string
  availableQuantity: number | string
  availabilityStatus: 'available' | 'unavailable'
  createdAt: string
  generalLocation: string
  district: string
  farmerName: string
  imageUrl: string | null
}

interface ProductListResponse {
  products: ApiProduct[]
  total: number
  limit: number
  offset: number
}

interface ApiInquiry {
  id: number
  productId: number
  productName: string
  requestedQuantity: number | string
  message: string | null
  status: string
  submittedAt: string
  farmerName: string
  unit: string
  imageUrl: string | null
}

interface ApiInquiryResponse extends ApiInquiry {
  responses?: Array<{ id: number; message: string; type: string; respondedAt: string }>
}

function displayCategory(value: string) {
  const categories: Record<string, string> = {
    'Cereals and grains': 'Grains & cereals',
    Legumes: 'Beans & pulses',
    'Root and tuber crops': 'Roots & tubers',
  }
  return categories[value] ?? value
}

export function mapMarketplaceProduct(product: ApiProduct): MarketplaceProduct {
  const unit = product.unitOfMeasurement
  const image = resolveAssetUrl(product.imageUrl) || '/images/products/tomatoes.png'
  const location = `${product.generalLocation}, ${product.district}`
  return {
    id: String(product.id),
    name: product.name,
    category: displayCategory(product.category),
    price: Number(product.price),
    unit,
    quantity: Number(product.availableQuantity),
    location,
    district: product.district,
    availability: product.availabilityStatus === 'available' ? 'In stock' : 'Out of stock',
    image,
    gallery: [image],
    minimumOrder: 1,
    harvest: new Date(product.createdAt).toLocaleDateString(),
    quality: 'Fresh from the farm',
    description: product.description ?? 'Fresh produce listed by a local farmer.',
    farmer: {
      name: product.farmerName,
      location,
      image: '/images/farmers/marie.jpg',
    },
  }
}

export async function searchMarketplaceProducts(params: {
  search?: string
  district?: string
  minPrice?: number
  maxPrice?: number
  limit?: number
  offset?: number
}, signal?: AbortSignal) {
  const { data } = await api.get<{ data: ProductListResponse }>('/marketplace/products', { params, signal })
  return {
    products: data.data.products.map(mapMarketplaceProduct),
    total: data.data.total,
    limit: data.data.limit,
    offset: data.data.offset,
  }
}

export async function getMarketplaceProduct(id: string, signal?: AbortSignal) {
  const { data } = await api.get<{ data: { product: ApiProduct } }>(`/marketplace/products/${encodeURIComponent(id)}`, { signal })
  return mapMarketplaceProduct(data.data.product)
}

export async function createBuyerInquiry(productId: string, requestedQuantity: number, message: string) {
  const { data } = await api.post<{ data: { inquiryId: number; status: string } }>(
    `/marketplace/products/${encodeURIComponent(productId)}/inquiries`,
    { requestedQuantity, message },
  )
  return data.data
}

function mapInquiry(inquiry: ApiInquiryResponse, buyerName = 'Buyer'): BuyerPurchaseInquiry {
  const status: BuyerInquiryStatus = inquiry.status === 'accepted'
    ? 'Accepted'
    : inquiry.status === 'rejected' || inquiry.status === 'declined'
      ? 'Declined'
      : inquiry.status === 'closed'
        ? 'Closed'
        : inquiry.responses?.length ? 'Responded' : 'Pending'
  const response = inquiry.responses?.at(-1)?.message ?? ''
  return {
    id: String(inquiry.id),
    reference: `INQ-${String(inquiry.id).padStart(6, '0')}`,
    buyerName,
    buyerLocation: '',
    farmerName: inquiry.farmerName,
    productId: String(inquiry.productId),
    productName: inquiry.productName,
    image: resolveAssetUrl(inquiry.imageUrl) || '/images/products/tomatoes.png',
    unitPrice: 0,
    quantity: Number(inquiry.requestedQuantity),
    unit: inquiry.unit,
    preferredDate: 'Not specified',
    message: inquiry.message ?? '',
    response,
    status,
    createdAt: new Date(inquiry.submittedAt).toLocaleString(),
    sharePhone: false,
  }
}

export async function listBuyerInquiries(signal?: AbortSignal) {
  const { data } = await api.get<{ data: { inquiries: ApiInquiry[]; total: number } }>('/marketplace/inquiries', {
    params: { limit: 100, offset: 0 },
    signal,
  })
  return data.data.inquiries.map(inquiry => mapInquiry(inquiry))
}

export async function getBuyerInquiry(id: string, signal?: AbortSignal) {
  const { data } = await api.get<{ data: { inquiry: ApiInquiryResponse } }>(`/marketplace/inquiries/${encodeURIComponent(id)}`, { signal })
  return mapInquiry(data.data.inquiry)
}

export async function submitProductReport(id: string, reason: string, description?: string) {
  return api.post(`/marketplace/products/${encodeURIComponent(id)}/reports`, { reason, description })
}
