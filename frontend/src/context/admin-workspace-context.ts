import { createContext } from 'react'
import type { AdminUser, FarmerApplication, AdminVerificationStatus, ModerationProduct, ProductModerationStatus } from '../types/admin.types'

export interface AdminWorkspaceValue {
  loading: boolean
  error: string
  users: AdminUser[]
  applications: FarmerApplication[]
  moderationProducts: ModerationProduct[]
  setUserStatus: (id: string, status: AdminUser['status']) => Promise<void>
  updateUser: (id: string, changes: Partial<Pick<AdminUser, 'name' | 'email' | 'phone' | 'role' | 'district'>>) => void
  addUser: (user: AdminUser) => void
  setApplicationStatus: (id: string, status: AdminVerificationStatus, reviewNote?: string) => void
  setProductStatus: (id: string, status: ProductModerationStatus, reason?: string) => Promise<void>
}

export const AdminWorkspaceContext = createContext<AdminWorkspaceValue | null>(null)
