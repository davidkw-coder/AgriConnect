export type AdminRole = 'Farmer' | 'Buyer' | 'Administrator'
export type AdminUserStatus = 'Active' | 'Suspended' | 'Inactive'
export type AdminVerificationStatus = 'Pending review' | 'Under review' | 'Approved' | 'Rejected' | 'More information required'
export type ProductModerationStatus = 'Pending review' | 'Approved' | 'Flagged' | 'Rejected' | 'Draft'

export interface AdminUser {
  id: string
  name: string
  email: string
  phone: string
  role: AdminRole
  district: string
  joined: string
  status: AdminUserStatus
  verification: 'Verified' | 'Pending' | 'Rejected' | null
  image: string
}

export interface VerificationDocument {
  id: string
  name: string
  metadata: string
}

export interface FarmerApplication {
  id: string
  name: string
  farmName: string
  district: string
  sector: string
  phone: string
  farmType: string
  products: string
  farmSize: string
  submitted: string
  status: AdminVerificationStatus
  documents: VerificationDocument[]
  image: string
  reviewNote?: string
  rejectionReason?: string
}

export interface ModerationProduct {
  id: string
  name: string
  farmer: string
  farm: string
  category: string
  description: string
  image: string
  price: number
  unit: string
  quantity: number
  district: string
  submitted: string
  status: ProductModerationStatus
  moderationReason?: string
}
