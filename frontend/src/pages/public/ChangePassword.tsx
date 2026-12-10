import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import { getApiErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { useLanguage } from '../../i18n/LanguageProvider'

export default function ChangePassword() {
  const { user, changePassword } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!user) return <Navigate to="/login" replace />

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const currentPassword = String(form.get('currentPassword') ?? '')
    const newPassword = String(form.get('newPassword') ?? '')
    const confirmPassword = String(form.get('confirmPassword') ?? '')
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{12,72}$/.test(newPassword)) {
      setError(t('Use 12–72 characters with uppercase, lowercase, a number, and a symbol.'))
      return
    }
    if (newPassword !== confirmPassword) {
      setError(t('Password confirmation does not match.'))
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await changePassword(currentPassword, newPassword, confirmPassword)
      navigate('/login', { replace: true, state: { message: t('Password changed. Sign in with your new password.') } })
    } catch (requestError) {
      setError(t(getApiErrorMessage(requestError, 'Could not change your password. Please try again.')))
    } finally {
      setSubmitting(false)
    }
  }

  return <AuthLayout><div className="auth-form-wrap">
    <h1>{t('Change your password.')}</h1>
    <p className="auth-intro">{t('Set a new password before continuing to your AgriConnect workspace.')}</p>
    <form className="auth-form" onSubmit={submit}>
      <label>{t('Temporary or current password')}<input name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label>{t('New password')}<input name="newPassword" type="password" autoComplete="new-password" required /></label>
      <label>{t('Confirm new password')}<input name="confirmPassword" type="password" autoComplete="new-password" required /></label>
      {error && <p className="auth-error" role="alert">{t(error)}</p>}
      <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? t('Updating…') : t('Update password')}</button>
    </form>
    <p className="auth-switch"><Link to="/">{t('Return to marketplace')}</Link></p>
  </div></AuthLayout>
}
