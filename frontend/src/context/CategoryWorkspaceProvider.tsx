import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/useAuth'
import { getApiErrorMessage } from '../api/client'
import {
  deleteAdminCategory,
  listAdminCategories,
  saveAdminCategory,
  setAdminCategoryVisibility,
} from '../api/admin'
import { CategoryWorkspaceContext } from './category-context'
import type { ProductCategory } from '../types/category.types'

export function CategoryWorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [uncategorizedCount, setUncategorizedCount] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const loading = user?.role === 'ADMIN' && !loaded

  useEffect(() => {
    if (user?.role !== 'ADMIN') return
    const controller = new AbortController()
    listAdminCategories(controller.signal)
      .then(result => {
        setCategories(result.categories)
        setUncategorizedCount(result.uncategorizedCount)
        setError('')
        setLoaded(true)
      })
      .catch(requestError => {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(requestError, 'Could not load categories.'))
          setLoaded(true)
        }
      })
    return () => controller.abort()
  }, [user?.role])

  const saveCategory = useCallback(async (category: ProductCategory) => {
    try {
      const saved = await saveAdminCategory(category)
      setCategories(items => {
        const exists = items.some(item => item.id === saved.id)
        return exists ? items.map(item => item.id === saved.id ? saved : item) : [...items, saved]
      })
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not save this category.'))
      throw requestError
    }
  }, [])

  const toggleCategory = useCallback(async (id: string, active: boolean) => {
    try {
      await setAdminCategoryVisibility(id, active)
      setCategories(items => items.map(item => item.id === id ? { ...item, active } : item))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update category visibility.'))
      throw requestError
    }
  }, [])

  const removeCategory = useCallback(async (id: string) => {
    try {
      await deleteAdminCategory(id)
      setCategories(items => items
        .filter(item => item.id !== id)
        .map(item => item.parentCategoryId === id ? { ...item, parentCategoryId: undefined } : item))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not delete this category.'))
      throw requestError
    }
  }, [])

  const value = useMemo(() => ({
    categories,
    uncategorizedCount,
    loading,
    error,
    saveCategory,
    toggleCategory,
    removeCategory,
  }), [categories, uncategorizedCount, loading, error, saveCategory, toggleCategory, removeCategory])
  return <CategoryWorkspaceContext.Provider value={value}>{children}</CategoryWorkspaceContext.Provider>
}
