import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, authStorageKey } from '../api/client'
import { AuthContext, type AuthUser } from './auth-context'

interface LoginResponse {
  user: Omit<AuthUser, 'mustChangePassword'>
  token: string
  mustChangePassword: boolean
}

interface StoredAuth {
  token: string
  user: AuthUser
}

function readStoredAuth(): StoredAuth | null {
  const stored = localStorage.getItem(authStorageKey) ?? sessionStorage.getItem(authStorageKey)
  if (!stored) return null
  try {
    const value = JSON.parse(stored) as StoredAuth
    if (typeof value.token === 'string' && value.user && Number.isSafeInteger(value.user.id)) return value
  } catch {
    localStorage.removeItem(authStorageKey)
    sessionStorage.removeItem(authStorageKey)
  }
  return null
}

function storeAuth(value: StoredAuth, remember: boolean) {
  const storage = remember ? localStorage : sessionStorage
  const otherStorage = remember ? sessionStorage : localStorage
  otherStorage.removeItem(authStorageKey)
  storage.setItem(authStorageKey, JSON.stringify(value))
}

function clearStoredAuth() {
  localStorage.removeItem(authStorageKey)
  sessionStorage.removeItem(authStorageKey)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readStoredAuth()?.user ?? null)
  const [loading, setLoading] = useState(() => {
    const stored = readStoredAuth()
    return Boolean(stored?.token && !stored.user.mustChangePassword)
  })

  const clearAuth = useCallback(() => {
    clearStoredAuth()
    setUser(null)
    setLoading(false)
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => clearAuth()
    window.addEventListener('agriconnect:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('agriconnect:unauthorized', handleUnauthorized)
  }, [clearAuth])

  useEffect(() => {
    const stored = readStoredAuth()
    if (!stored || stored.user.mustChangePassword) return
    const controller = new AbortController()
    api.get<{ data: { user: Omit<AuthUser, 'mustChangePassword'> } }>('/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        const refreshed = { ...data.data.user, mustChangePassword: false }
        storeAuth({ token: stored.token, user: refreshed }, localStorage.getItem(authStorageKey) !== null)
        setUser(refreshed)
      })
      .catch(() => undefined)
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const { data } = await api.post<{ data: LoginResponse }>('/auth/login', { email, password })
    const nextUser: AuthUser = {
      ...data.data.user,
      mustChangePassword: data.data.mustChangePassword,
    }
    storeAuth({ token: data.data.token, user: nextUser }, remember)
    setUser(nextUser)
    return nextUser
  }, [])

  const updateProfile = useCallback(async (profile: Pick<AuthUser, 'fullName' | 'email' | 'phone'>) => {
    const { data } = await api.patch<{ data: { user: Omit<AuthUser, 'mustChangePassword'> } }>('/auth/me', profile)
    const stored = readStoredAuth()
    const nextUser: AuthUser = {
      ...data.data.user,
      mustChangePassword: stored?.user.mustChangePassword ?? false,
    }
    if (stored) {
      storeAuth(
        { token: stored.token, user: nextUser },
        localStorage.getItem(authStorageKey) !== null,
      )
    }
    setUser(nextUser)
    return nextUser
  }, [])

  const logout = useCallback(async () => {
    try {
      if (readStoredAuth()) await api.post('/auth/logout')
    } finally {
      clearAuth()
    }
  }, [clearAuth])

  const changePassword = useCallback(async (currentPassword: string, newPassword: string, confirmPassword: string) => {
    await api.put('/auth/change-password', { currentPassword, newPassword, confirmPassword })
    clearAuth()
  }, [clearAuth])

  const value = useMemo(() => ({ user, loading, login, updateProfile, logout, changePassword }), [user, loading, login, updateProfile, logout, changePassword])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
