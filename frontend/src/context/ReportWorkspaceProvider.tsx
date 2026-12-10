import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ReportWorkspaceContext } from './report-context'
import type { ReportStatus } from '../types/report.types'
import { useAuth } from '../auth/useAuth'
import { getApiErrorMessage } from '../api/client'
import { listAdminReports, updateAdminReport } from '../api/admin'

export function ReportWorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [reports, setReports] = useState<Awaited<ReturnType<typeof listAdminReports>>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const refreshReports = useCallback(async (signal: AbortSignal) => {
    await Promise.resolve()
    if (signal.aborted) return
    if (user?.role !== 'ADMIN') {
      setReports([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const nextReports = await listAdminReports(signal)
      if (!signal.aborted) setReports(nextReports)
    } catch (requestError) {
      if (signal.aborted) return
      setError(getApiErrorMessage(requestError, 'Could not load reports.'))
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [user?.role])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => refreshReports(controller.signal))
    return () => controller.abort()
  }, [refreshReports])

  const updateReport = useCallback(async (id: string, status: ReportStatus) => {
    const apiStatus = status === 'under_review' ? 'reviewed' : status
    try {
      await updateAdminReport(id, apiStatus)
      setReports(items => items.map(report => report.id === id ? { ...report, status } : report))
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update this report.'))
      throw requestError
    }
  }, [])

  const value = useMemo(() => ({
    loading,
    error,
    reports,
    updateReport,
  }), [loading, error, reports, updateReport])
  return <ReportWorkspaceContext.Provider value={value}>{children}</ReportWorkspaceContext.Provider>
}
