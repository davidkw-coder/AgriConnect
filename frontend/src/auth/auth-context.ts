import { createContext } from 'react'

export type UserRole = 'ADMIN' | 'BUYER' | 'FARMER'

export interface AuthUser {
  id: number
  fullName: string
  email: string
  phone: string | null
  role: UserRole
  district?: string
  generalLocation?: string
  mustChangePassword: boolean
}

export interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string, remember: boolean) => Promise<AuthUser>
  updateProfile: (profile: Pick<AuthUser, 'fullName' | 'email' | 'phone'>) => Promise<AuthUser>
  logout: () => Promise<void>
  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
