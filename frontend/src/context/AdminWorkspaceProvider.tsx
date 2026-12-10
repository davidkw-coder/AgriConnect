import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { initialApplications } from '../data/adminWorkspace'
import { AdminWorkspaceContext, type AdminWorkspaceValue } from './admin-workspace-context'
import type { AdminUser, AdminVerificationStatus, ProductModerationStatus } from '../types/admin.types'
import { useAuth } from '../auth/useAuth'
import { getApiErrorMessage } from '../api/client'
import { listAdminProducts, listAdminUsers, moderateAdminProduct, setAdminUserStatus } from '../api/admin'

export function AdminWorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [applications, setApplications] = useState(initialApplications)
  const [moderationProducts, setModerationProducts] = useState<AdminWorkspaceValue['moderationProducts']>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const refreshWorkspace = useCallback(async (signal: AbortSignal) => {
    await Promise.resolve()
    if (signal.aborted) return
    if (user?.role !== 'ADMIN') {
      setUsers([])
      setModerationProducts([])
      return
    }
    setLoading(true)
    setError('')
    try {
      const [nextUsers, nextProducts] = await Promise.all([listAdminUsers(signal), listAdminProducts(signal)])
      if (signal.aborted) return
      setUsers(nextUsers)
      setModerationProducts(nextProducts)
    } catch (requestError) {
      if (signal.aborted) return
      setError(getApiErrorMessage(requestError, 'Could not load administration data.'))
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [user?.role])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => refreshWorkspace(controller.signal))
    return () => controller.abort()
  }, [refreshWorkspace])

  const changeUserStatus = useCallback(async (id: string, status: AdminUser['status']) => {
    try {
      await setAdminUserStatus(id, status === 'Active' ? 'active' : status === 'Inactive' ? 'inactive' : 'suspended')
      setUsers(items => items.map(userItem => userItem.id === id ? { ...userItem, status } : userItem))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update this account.'))
      throw requestError
    }
  }, [])

  const changeProductStatus = useCallback(async (id: string, status: ProductModerationStatus, reason?: string) => {
    try {
      await moderateAdminProduct(id, status === 'Approved' ? 'restore' : 'disable', reason)
      setModerationProducts(items => items.map(product => product.id === id
        ? { ...product, status, moderationReason: reason }
        : product))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update this product listing.'))
      throw requestError
    }
  }, [])

  const value = useMemo(() => ({
    loading,
    error,
    users,
    applications,
    moderationProducts,
    setUserStatus: changeUserStatus,
    updateUser: (id: string, changes: Partial<Pick<AdminUser, 'name' | 'email' | 'phone' | 'role' | 'district'>>) => setUsers(items => items.map(user => user.id === id ? { ...user, ...changes } : user)),
    addUser: (user: AdminUser) => setUsers(items => [user, ...items]),
    setApplicationStatus: (id: string, status: AdminVerificationStatus, reviewNote?: string) => {
      const application = applications.find(item => item.id === id)
      setApplications(items => items.map(item => item.id === id ? { ...item, status, reviewNote, rejectionReason:status === 'Rejected' ? reviewNote : undefined } : item))
      if (application) {
        const verification = status === 'Approved' ? 'Verified' : status === 'Rejected' ? 'Rejected' : 'Pending'
        setUsers(items => items.map(user => user.name === application.name && user.role === 'Farmer' ? { ...user, verification } : user))
      }
    },
    setProductStatus: changeProductStatus,
  }), [loading, error, users, applications, moderationProducts, changeUserStatus, changeProductStatus])
  return <AdminWorkspaceContext.Provider value={value}>{children}</AdminWorkspaceContext.Provider>
}
