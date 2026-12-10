import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { initialFarmProfile } from '../data/farmProfile'
import { FarmerWorkspaceContext } from './farmer-workspace-context'
import type { FarmerInquiry, FarmerProduct, InquiryStatus } from '../types/farmer.types'
import type { FarmProfileData } from '../types/farm.types'
import { useAuth } from '../auth/useAuth'
import { getApiErrorMessage } from '../api/client'
import {
  archiveFarmerProduct,
  getFarmerProfile,
  listFarmerCategories,
  listFarmerInquiries,
  listFarmerProducts,
  removeFarmerCoverImage,
  respondToFarmerInquiry,
  saveFarmerProduct,
  uploadFarmerProfilePicture,
  uploadFarmerCoverImage,
  updateFarmerProfile,
} from '../api/farmer'
import type { FarmerCategory } from '../api/farmer'

export function FarmerWorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [products, setProducts] = useState<FarmerProduct[]>([])
  const [inquiries, setInquiries] = useState<FarmerInquiry[]>([])
  const [categories, setCategories] = useState<FarmerCategory[]>([])
  const [farmProfile, setFarmProfile] = useState(initialFarmProfile)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const refreshWorkspace = useCallback(async (signal: AbortSignal) => {
    await Promise.resolve()
    if (signal.aborted) return
    if (user?.role !== 'FARMER') {
      setProducts([])
      setInquiries([])
      setCategories([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [nextProducts, nextInquiries, nextProfile, nextCategories] = await Promise.all([
        listFarmerProducts(signal),
        listFarmerInquiries(signal),
        getFarmerProfile(signal),
        listFarmerCategories(signal),
      ])
      if (signal.aborted) return
      setProducts(nextProducts)
      setInquiries(nextInquiries)
      setFarmProfile(current => ({ ...current, ...nextProfile, province: nextProfile.province || current.province }))
      setCategories(nextCategories)
    } catch (requestError) {
      if (signal.aborted) return
      setError(getApiErrorMessage(requestError, 'Could not load your farmer workspace.'))
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [user?.role])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => refreshWorkspace(controller.signal))
    return () => controller.abort()
  }, [refreshWorkspace])

  const saveProduct = useCallback(async (product: FarmerProduct, image?: File) => {
    try {
      const saved = await saveFarmerProduct(product, image)
      setProducts(items => items.some(item => item.id === saved.id)
        ? items.map(item => item.id === saved.id ? saved : item)
        : [saved, ...items])
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not save this product.'))
      throw requestError
    }
  }, [])

  const deleteProduct = useCallback(async (id: string) => {
    try {
      await archiveFarmerProduct(id)
      setProducts(items => items.filter(item => item.id !== id))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not archive this product.'))
      throw requestError
    }
  }, [])

  const setInquiryStatus = useCallback(async (id: string, status: InquiryStatus, response?: string) => {
    const action = status === 'Confirmed' ? 'accepted' : status === 'Declined' ? 'declined' : 'message'
    try {
      await respondToFarmerInquiry(id, action, response)
      setInquiries(await listFarmerInquiries())
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update this inquiry.'))
      throw requestError
    }
  }, [])

  const updateFarmProfile = useCallback(async (profile: FarmProfileData) => {
    try {
      const saved = await updateFarmerProfile(profile)
      setFarmProfile(current => ({ ...current, ...profile, ...saved }))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update your farm profile.'))
      throw requestError
    }
  }, [])

  const updateProfilePicture = useCallback(async (file: File) => {
    try {
      await uploadFarmerProfilePicture(file)
      const saved = await getFarmerProfile()
      setFarmProfile(current => ({ ...current, ...saved }))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update your profile picture.'))
      throw requestError
    }
  }, [])

  const updateCoverImage = useCallback(async (file: File) => {
    try {
      const saved = await uploadFarmerCoverImage(file)
      setFarmProfile(current => ({ ...current, ...saved }))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update your farm cover image.'))
      throw requestError
    }
  }, [])

  const removeCoverImage = useCallback(async () => {
    try {
      const saved = await removeFarmerCoverImage()
      setFarmProfile(current => ({ ...current, ...saved }))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not remove your farm cover image.'))
      throw requestError
    }
  }, [])

  const value = useMemo(() => ({
    loading,
    error,
    categories,
    products,
    inquiries,
    farmProfile,
    saveProduct,
    deleteProduct,
    setInquiryStatus,
    updateFarmProfile,
    updateProfilePicture,
    updateCoverImage,
    removeCoverImage,
  }), [loading, error, categories, products, inquiries, farmProfile, saveProduct, deleteProduct, setInquiryStatus, updateFarmProfile, updateProfilePicture, updateCoverImage, removeCoverImage])
  return <FarmerWorkspaceContext.Provider value={value}>{children}</FarmerWorkspaceContext.Provider>
}
