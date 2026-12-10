export interface MarketplaceProduct {
  id: string
  name: string
  categoryId?: number
  category: string
  price: number
  unit: string
  quantity: number
  location: string
  district: string
  availability: string
  image: string
  gallery?: string[]
  minimumOrder: number
  harvest: string
  quality: string
  description: string
  farmer: {
    name: string
    location: string
    image: string
  }
}

export const products: MarketplaceProduct[]
