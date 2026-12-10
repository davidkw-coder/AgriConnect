import { createContext } from 'react'
import type { FarmerInquiry, FarmerProduct, InquiryStatus } from '../types/farmer.types'
import type { FarmProfileData } from '../types/farm.types'
import type { FarmerCategory } from '../api/farmer'

export interface FarmerWorkspaceValue {
  loading: boolean
  error: string
  categories: FarmerCategory[]
  products: FarmerProduct[]
  inquiries: FarmerInquiry[]
  farmProfile: FarmProfileData
  saveProduct: (product: FarmerProduct, image?: File) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  setInquiryStatus: (id: string, status: InquiryStatus, response?: string) => Promise<void>
  updateFarmProfile: (profile: FarmProfileData) => Promise<void>
  updateProfilePicture: (file: File) => Promise<void>
}

export const FarmerWorkspaceContext = createContext<FarmerWorkspaceValue | null>(null)
