import axios, { AxiosError } from 'axios'

const authStorageKey = 'agriconnect.auth'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use(config => {
  const saved = localStorage.getItem(authStorageKey) ?? sessionStorage.getItem(authStorageKey)
  if (saved) {
    try {
      const { token } = JSON.parse(saved) as { token?: string }
      if (token) config.headers.Authorization = `Bearer ${token}`
    } catch {
      localStorage.removeItem(authStorageKey)
      sessionStorage.removeItem(authStorageKey)
    }
  }
  return config
})

api.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error) && error.response?.status === 401
        && !error.config?.url?.endsWith('/auth/login')) {
      localStorage.removeItem(authStorageKey)
      sessionStorage.removeItem(authStorageKey)
      window.dispatchEvent(new Event('agriconnect:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: unknown; errors?: unknown } | undefined
    if (typeof data?.message === 'string') return data.message
    if (Array.isArray(data?.errors)) return data.errors.filter((item): item is string => typeof item === 'string').join(', ')
    if (!error.response) return 'Cannot reach AgriConnect. Check that the backend is running and try again.'
  }
  if (error instanceof AxiosError && error.message) return error.message
  return fallback
}

export function resolveAssetUrl(value?: string | null): string {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value

  const apiUrl = import.meta.env.VITE_API_URL
  const origin = apiUrl?.startsWith('http') ? new URL(apiUrl).origin : window.location.origin
  return new URL(value, origin).toString()
}

export { authStorageKey }
