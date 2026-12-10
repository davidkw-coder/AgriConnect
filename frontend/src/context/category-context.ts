import { createContext } from 'react'
import type { ProductCategory } from '../types/category.types'

export interface CategoryWorkspaceValue {
  categories: ProductCategory[]
  uncategorizedCount: number
  loading: boolean
  error: string
  saveCategory: (category: ProductCategory) => Promise<void>
  toggleCategory: (id: string, active: boolean) => Promise<void>
  removeCategory: (id: string) => Promise<void>
}

export const CategoryWorkspaceContext = createContext<CategoryWorkspaceValue | null>(null)
