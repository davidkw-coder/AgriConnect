export type ProductStatus = 'Active' | 'Low stock' | 'Out of stock' | 'Draft'
export type InquiryStatus = 'New' | 'Replied' | 'Confirmed' | 'Declined'

export interface FarmerProduct {
  id: string
  name: string
  category: string
  categoryId?: number
  code: string
  price: number | null
  unit: string
  quantity: number
  status: ProductStatus
  updated: string
  image: string
  description: string
  location: string
  generalLocation?: string
  district?: string
  views: number
  inquiries: number
}

export interface FarmerInquiry {
  id: string
  reference: string
  buyer: string
  location: string
  buyerImage?: string
  productId: string
  productName: string
  quantity: number
  unit: string
  status: InquiryStatus
  received: string
  message: string
  response: string
}
