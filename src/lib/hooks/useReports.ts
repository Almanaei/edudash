import { useState, useCallback } from 'react'

export interface ReportOptions {
  type: 'enrollments' | 'payments' | 'students' | 'teachers' | 'courses'
  format: 'json' | 'csv' | 'pdf'
  startDate?: string
  endDate?: string
  courseId?: string
  studentId?: string
  teacherId?: string
  locale?: 'en' | 'ar'
}

export interface ReportData {
  type: string
   
  summary: any
   
  data: any[]
  generatedAt: string
}

export function useReports() {
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generateReport = useCallback(async (options: ReportOptions): Promise<ReportData | null> => {
    try {
      setIsGenerating(true)
      setError(null)

      const params = new URLSearchParams()
      params.append('type', options.type)
      params.append('format', options.format)
      
      if (options.startDate) params.append('startDate', options.startDate)
      if (options.endDate) params.append('endDate', options.endDate)
      if (options.courseId) params.append('courseId', options.courseId)
      if (options.studentId) params.append('studentId', options.studentId)
      if (options.teacherId) params.append('teacherId', options.teacherId)
      if (options.locale) params.append('locale', options.locale)

      const response = await fetch(`/api/reports?${params.toString()}`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to generate report`)
      }

      if (options.format === 'json') {
        return await response.json()
      } else {
        // For CSV and PDF, handle as blob download
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${options.type}_report_${new Date().toISOString().split('T')[0]}.${options.format}`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        return null
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    } finally {
      setIsGenerating(false)
    }
  }, [])

  const downloadReport = useCallback(async (options: Omit<ReportOptions, 'format'> & { format: 'csv' | 'pdf' }) => {
    return generateReport(options)
  }, [generateReport])

  return {
    generateReport,
    downloadReport,
    isGenerating,
    error,
  }
}