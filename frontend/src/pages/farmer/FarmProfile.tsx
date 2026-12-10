import { useMemo, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Camera, Check, Eye, MapPin, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace'
import type { FarmProfileData } from '../../types/farm.types'
import { getApiErrorMessage } from '../../api/client'
import { useLanguage } from '../../i18n/LanguageProvider'

const profileSchema = z.object({
  farmerName: z.string().trim().min(2, 'Enter the farm owner name.'),
  district: z.string().trim().min(2, 'Enter a district.'),
  generalLocation: z.string().trim().min(2, 'Enter your village or general location.'),
  about: z.string().trim().max(5000, 'About your farm must be under 5,000 characters.'),
  phone: z.string().trim().min(9, 'Enter a valid phone number.'),
  email: z.string().trim().email('Enter a valid email address.'),
})
type ProfileFields = z.infer<typeof profileSchema>
export default function FarmProfile() {
  const { farmProfile, updateFarmProfile, updateProfilePicture, updateCoverImage: saveCoverImage, removeCoverImage, loading, error } = useFarmerWorkspace()
  const { t } = useLanguage()
  const coverImage = farmProfile.coverImage
  const [imageError, setImageError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [success, setSuccess] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingPicture, setUploadingPicture] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const formValues = useMemo<ProfileFields>(() => ({
    farmerName:farmProfile.farmerName,
    district:farmProfile.district,
    generalLocation:farmProfile.generalLocation ?? '',
    about:farmProfile.about,
    phone:farmProfile.phone,
    email:farmProfile.email,
  }), [
    farmProfile.farmerName,
    farmProfile.district,
    farmProfile.generalLocation,
    farmProfile.about,
    farmProfile.phone,
    farmProfile.email,
  ])
  const { register, handleSubmit, control, formState: { errors } } = useForm<ProfileFields>({
    resolver: zodResolver(profileSchema),
    values: formValues,
  })

  const updateCoverImage = async (file: File | undefined) => {
    if (!file) return
    setImageError('')
    if (!file.type.startsWith('image/')) {
      setImageError('Choose an image file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Images must be smaller than 5 MB.')
      return
    }
    setUploadingCover(true)
    try {
      await saveCoverImage(file)
      setSuccess(true)
      window.setTimeout(() => setSuccess(false), 3500)
    } catch (requestError) {
      setImageError(getApiErrorMessage(requestError, 'Could not save the farm cover image.'))
    } finally {
      setUploadingCover(false)
    }
  }

  const clearCoverImage = async () => {
    setUploadingCover(true)
    setImageError('')
    try {
      await removeCoverImage()
    } catch (requestError) {
      setImageError(getApiErrorMessage(requestError, 'Could not remove the farm cover image.'))
    } finally {
      setUploadingCover(false)
    }
  }

  const save = async (fields: ProfileFields) => {
    const updated: FarmProfileData = { ...farmProfile, ...fields, coverImage }
    setSaveError('')
    setSaving(true)
    try {
      await updateFarmProfile(updated)
      setSuccess(true)
      window.setTimeout(() => setSuccess(false), 3500)
    } catch (requestError) {
      setSaveError(getApiErrorMessage(requestError, 'Could not save your profile.'))
    } finally {
      setSaving(false)
    }
  }
  const saveProfilePicture = async (file: File | undefined) => {
    if (!file) return
    setImageError('')
    if (!file.type.startsWith('image/')) {
      setImageError('Choose an image file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Images must be smaller than 5 MB.')
      return
    }
    setUploadingPicture(true)
    try {
      await updateProfilePicture(file)
      setSuccess(true)
      window.setTimeout(() => setSuccess(false), 3500)
    } catch (requestError) {
      setImageError(getApiErrorMessage(requestError, 'Could not save the profile picture.'))
    } finally {
      setUploadingPicture(false)
    }
  }
  const aboutLength = useWatch({ control, name:'about' })?.length ?? 0

  return (
    <div className="farmer-page farm-profile-page">
      <div className="farmer-page-heading farm-profile-heading">
        <div>
          <span className="farmer-breadcrumb">{t('FARMER / WORKSPACE')}</span>
          <h1>{t('My farm profile')}</h1>
          <p>{t('Tell your story and help buyers get to know your farm.')}</p>
        </div>
        <div className="farm-profile-heading-actions">
          <Link className="farmer-secondary" to="/farmers/marie-uwase"><Eye size={14}/> {t('View public profile')}</Link>
          <button className="farmer-primary" type="submit" form="farm-profile-form" disabled={saving||loading}><Check size={14}/> {loading?t('Loading…'):saving?t('Saving…'):t('Save changes')}</button>
        </div>
      </div>
      {success && <div className="farmer-save-message"><Check size={14}/> {t('Your farm profile has been updated.')}</div>}
      {imageError && <p className="farm-image-error" role="alert">{t(imageError)}</p>}
      {(saveError||error)&&<p className="farm-image-error" role="alert">{t(saveError||error||'')}</p>}
      <form id="farm-profile-form" onSubmit={handleSubmit(save)} className="farm-profile-layout">
        <div className="farm-profile-form-column">
          <section className="farmer-card farm-info-card">
            <div className="farm-section-title"><div><h2>{t('Farm information')}</h2></div></div>
            <div className="farm-form-grid">
              <label className="farmer-form-field">{t('Farmer name')} *<input {...register('farmerName')} placeholder={t('Full name')}/>{errors.farmerName && <small className="farmer-field-error">{t(errors.farmerName.message ?? '')}</small>}</label>
              <label className="farmer-form-field">{t('District')} *<input {...register('district')} placeholder={t('District')}/>{errors.district && <small className="farmer-field-error">{t(errors.district.message ?? '')}</small>}</label>
              <label className="farmer-form-field">{t('Village / general location')}<input {...register('generalLocation')} placeholder={t('Village or general location')}/></label>
              <label className="farmer-form-field farm-about-field">{t('About your farm')}<textarea maxLength={5000} {...register('about')} placeholder={t('Share what makes your farm special...')}/>{errors.about && <small className="farmer-field-error">{t(errors.about.message ?? '')}</small>}<small className="farm-about-count">{t('Share your farming practices, specialities and story.')} {aboutLength} / 5000 {t('characters')}</small></label>
            </div>
          </section>
          <section className="farmer-card farm-contact-card">
            <div className="farm-section-title"><div><h2>{t('Contact & communication')}</h2></div></div>
            <div className="farm-form-grid">
              <label className="farmer-form-field">{t('Phone number')} *<input {...register('phone')} type="tel" placeholder="+250 7xx xxx xxx"/>{errors.phone && <small className="farmer-field-error">{t(errors.phone.message ?? '')}</small>}</label>
              <label className="farmer-form-field">{t('Email address')}<input {...register('email')} type="email" placeholder="you@example.com"/>{errors.email && <small className="farmer-field-error">{t(errors.email.message ?? '')}</small>}</label>
            </div>
            <p className="farm-photo-recommendation">{t('Your name, location, description, email, and phone number are saved to your account.')}</p>
          </section>
          <div className="farm-verified-note"><div className="farm-verified-copy"><Check size={17}/><div><strong>{t('Keep your farm information current')}</strong><span>{t('Profile updates are saved to your AgriConnect account.')}</span></div></div><span className="farm-status-chip">{t('Farm profile')}</span></div>
        </div>
        <div className="farm-profile-preview-column">
          <section className="farmer-card farm-preview-card">
            <div className="farm-preview-cover">
              {coverImage && <img src={coverImage} alt="Farm cover" />}
              <label className="farm-image-edit cover-edit"><Camera size={13}/> {uploadingCover?t('Uploading…'):t('Change cover')}<input type="file" accept="image/*" disabled={uploadingCover} onChange={event => updateCoverImage(event.target.files?.[0])}/></label>
              {coverImage && <button className="farm-image-remove cover-remove" type="button" disabled={uploadingCover} onClick={() => void clearCoverImage()} aria-label={t('Remove cover photo')}><Trash2 size={12}/></button>}
            </div>
            <div className="farm-preview-details">
              <div className="farm-avatar-wrap">{farmProfile.profileImage && <img src={farmProfile.profileImage} alt="Farm owner" />}</div>
              <span className="farm-preview-verified">{t('PUBLIC PROFILE PREVIEW')}</span>
              <h2>{farmProfile.farmName}</h2><p>{farmProfile.farmerName}</p>
              <span className="farm-preview-location"><MapPin size={12}/>{farmProfile.generalLocation}, {farmProfile.district}</span>
              <div className="farm-preview-about"><strong>{farmProfile.about || t('Add a description of your farm.')}</strong><span>{farmProfile.phone}</span></div>
              <Link to="/farmers/marie-uwase" className="farm-public-link">{t('PUBLIC PROFILE PREVIEW')}</Link>
            </div>
          </section>
          <section className="farmer-card farm-photo-card">
            <div className="farm-section-title"><div><h2>{t('Farm photography')}</h2><p>{t('Let buyers see where their food comes from.')}</p></div></div>
            <label className="farm-photo-upload"><Camera size={13}/><strong>{uploadingCover?t('Uploading…'):t('Change cover photo')}</strong><input type="file" accept="image/*" disabled={uploadingCover} onChange={event => updateCoverImage(event.target.files?.[0])}/></label>
            <label className="farm-photo-upload"><Camera size={13}/><strong>{uploadingPicture?t('Uploading…'):t('Change profile photo')}</strong><input type="file" accept="image/*" disabled={uploadingPicture} onChange={event => saveProfilePicture(event.target.files?.[0])}/></label>
            <small className="farm-photo-recommendation">{t('Profile and cover photos are saved to your account.')}</small>
          </section>
        </div>
      </form>
    </div>
  )
}
