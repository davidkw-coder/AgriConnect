import { createContext } from 'react'
import type { PlatformReport, ReportStatus } from '../types/report.types'

export interface ReportWorkspaceValue {
  loading: boolean
  error: string
  reports: PlatformReport[]
  updateReport: (id: string, status: ReportStatus) => Promise<void>
}

export const ReportWorkspaceContext = createContext<ReportWorkspaceValue | null>(null)
