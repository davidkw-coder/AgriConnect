import { api, resolveAssetUrl } from './client'
import type { AdminUser, ModerationProduct } from '../types/admin.types'
import type { PlatformReport } from '../types/report.types'

interface ApiAdminUser {
  id: number
  fullName: string
  email: string
  phone: string | null
  role: 'FARMER' | 'BUYER' | 'ADMIN'
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE'
  createdAt: string
  district?: string
}

interface ApiAdminProduct {
  id: number
  name: string
  description: string | null
  category: string
  price: number | string
  unitOfMeasurement: string
  availableQuantity: number | string
  availabilityStatus: 'available' | 'unavailable'
  archived: boolean
  archivedAt: string | null
  createdAt: string
  district: string
  generalLocation: string
  farmer: { fullName: string; email: string }
  imageUrl: string | null
}

interface ApiReport {
  id: number
  productId: number
  product: { name: string; farmer: { fullName: string } }
  reporter: { fullName: string }
  reason: string
  description: string | null
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed'
  createdAt: string
}

interface PageResult<T> {
  rows: T[]
  total: number
}

async function loadAllPages<T>(loadPage: (offset: number) => Promise<PageResult<T>>) {
  const pageSize = 100
  const firstPage = await loadPage(0)
  const rows = firstPage.rows
  for (let offset = pageSize; offset < firstPage.total; offset += pageSize * 5) {
    const offsets = Array.from(
      { length: Math.min(5, Math.ceil((firstPage.total - offset) / pageSize)) },
      (_, index) => offset + index * pageSize,
    )
    const pages = await Promise.all(offsets.map(loadPage))
    pages.forEach(page => rows.push(...page.rows))
  }
  return rows
}

export function mapAdminUser(user: ApiAdminUser): AdminUser {
  return {
    id: String(user.id),
    name: user.fullName,
    email: user.email,
    phone: user.phone ?? '',
    role: user.role === 'ADMIN' ? 'Administrator' : user.role === 'FARMER' ? 'Farmer' : 'Buyer',
    district: user.district ?? '—',
    joined: new Date(user.createdAt).toLocaleDateString(),
    status: user.status === 'ACTIVE' ? 'Active' : user.status === 'INACTIVE' ? 'Inactive' : 'Suspended',
    verification: null,
    image: '/images/farmers/marie.jpg',
  }
}

function mapAdminProduct(product: ApiAdminProduct): ModerationProduct {
  return {
    id: String(product.id),
    name: product.name,
    farmer: product.farmer.fullName,
    farm: `${product.farmer.fullName}'s Farm`,
    category: product.category,
    description: product.description ?? '',
    image: resolveAssetUrl(product.imageUrl) || '/images/products/tomatoes.png',
    price: Number(product.price),
    unit: product.unitOfMeasurement,
    quantity: Number(product.availableQuantity),
    district: `${product.generalLocation}, ${product.district}`,
    submitted: new Date(product.createdAt).toLocaleDateString(),
    status: product.archived ? 'Rejected' : 'Approved',
  }
}

function mapReport(report: ApiReport): PlatformReport {
  const reasonLabel = report.reason.replaceAll('_', ' ')
  const priority = report.reason === 'prohibited' || report.reason === 'inappropriate' ? 'high' : 'medium'
  return {
    id: String(report.id),
    reporterName: report.reporter.fullName,
    reportedUser: report.product.farmer.fullName,
    reportedItem: report.product.name,
    reportedItemId: String(report.productId),
    itemType: 'Product listing',
    type: reasonLabel,
    description: report.description ?? '',
    priority,
    status: report.status === 'reviewed' ? 'under_review' : report.status,
    createdAt: new Date(report.createdAt).toLocaleString(),
    reporterNote: report.description ?? reasonLabel,
  }
}

export async function listAdminUsers(signal?: AbortSignal) {
  return loadAllPages(async offset => {
    const { data } = await api.get<{ data: { users: ApiAdminUser[]; pagination: { total: number } } }>('/admin/users', {
      params: { limit: 100, offset },
      signal,
    })
    return { rows: data.data.users.map(mapAdminUser), total: data.data.pagination.total }
  })
}

export async function setAdminUserStatus(id: string, status: 'active' | 'suspended' | 'inactive') {
  await api.patch(`/admin/users/${encodeURIComponent(id)}/status`, { status })
}

export async function createAdminManagedUser(input: {
  name: string
  email: string
  phone: string
  role: 'FARMER' | 'BUYER'
  district?: string
  generalLocation?: string
}) {
  const path = input.role === 'FARMER' ? '/auth/register/farmer' : '/auth/register/buyer'
  const { data } = await api.post<{ data: {
    user: { id: number; fullName: string; email: string; phone: string | null; role: string; district?: string }
    credentials?: { temporaryPassword: string }
  } }>(path, {
    fullName: input.name,
    email: input.email,
    phone: input.phone,
    ...(input.role === 'FARMER' ? { district: input.district, generalLocation: input.generalLocation } : {}),
  })
  const created = data.data.user
  return {
    user: {
      id: String(created.id),
      name: created.fullName,
      email: created.email,
      phone: created.phone ?? '',
      role: input.role === 'FARMER' ? 'Farmer' : 'Buyer',
      district: created.district ?? '—',
      joined: new Date().toLocaleDateString(),
      status: 'Active',
      verification: null,
      image: '/images/farmers/marie.jpg',
    } satisfies AdminUser,
    temporaryPassword: data.data.credentials?.temporaryPassword,
  }
}

export async function listAdminProducts(signal?: AbortSignal) {
  return loadAllPages(async offset => {
    const { data } = await api.get<{ data: { products: ApiAdminProduct[]; total: number } }>('/admin/products', {
      params: { status: 'all', limit: 100, offset },
      signal,
    })
    return { rows: data.data.products.map(mapAdminProduct), total: data.data.total }
  })
}

export async function moderateAdminProduct(id: string, action: 'disable' | 'restore', reason?: string) {
  await api.patch(`/admin/products/${encodeURIComponent(id)}/moderation`, { action, reason })
}

export async function listAdminReports(signal?: AbortSignal) {
  return loadAllPages(async offset => {
    const { data } = await api.get<{ data: { reports: ApiReport[]; total: number } }>('/admin/reports', {
      params: { limit: 100, offset },
      signal,
    })
    return { rows: data.data.reports.map(mapReport), total: data.data.total }
  })
}

export async function updateAdminReport(id: string, status: 'pending' | 'reviewed' | 'resolved' | 'dismissed') {
  await api.patch(`/admin/reports/${encodeURIComponent(id)}`, { status })
}
