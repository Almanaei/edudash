import { useState, useEffect, useCallback } from 'react'

export interface DashboardOverview {
  totalStudents: number
  totalCourses: number
  totalTeachers: number
  activeEnrollments: number
  currentMonthRevenue: number
  previousMonthRevenue: number
  currentMonthEnrollments: number
  previousMonthEnrollments: number
  revenueGrowth: number
  enrollmentGrowth: number
  pendingPayments: number
}

export interface RecentActivity {
  type: string
  id: string
  name: string
  nameAr: string
  createdAt: string
  action: string
}

export interface TrendData {
  month: string
  monthName: string
  monthNameAr: string
  count?: number
  revenue?: number
}

export interface UpcomingCourse {
  id: string
  name: string
  nameAr: string
  startDate: string
  endDate: string
  _count: {
    enrollments: number
  }
}

export interface TopCourse {
  id: string
  name: string
  nameAr: string
  fee: number
  _count: {
    enrollments: number
  }
}

export interface DashboardData {
  overview: DashboardOverview
  recentActivities: RecentActivity[]
  enrollmentTrends: TrendData[]
  revenueTrends: TrendData[]
  upcomingCourses: UpcomingCourse[]
  topCourses: TopCourse[]
}

interface UseDashboardOverviewProps {
  period?: string
}

export function useDashboardOverview({ 
  period = 'month' 
}: UseDashboardOverviewProps = {}) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchOverview = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      const params = new URLSearchParams({
        period,
      })

      const response = await fetch(`/api/dashboard/overview?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard overview')
      }

      const overviewData = await response.json()
      setData(overviewData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [period])

  const refreshData = () => {
    fetchOverview()
  }

  useEffect(() => {
    fetchOverview()
  }, [period, fetchOverview])

  // Format currency for display
  const formatCurrency = (amount: number, locale = 'en') => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  // Format number for display
  const formatNumber = (num: number, locale = 'en') => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US').format(num)
  }

  // Format percentage
  const formatPercentage = (num: number, locale = 'en') => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(num / 100)
  }

  // Format date for display
  const formatDate = (dateString: string, locale = 'en') => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date)
  }

  // Format relative time
  const formatRelativeTime = (dateString: string, locale = 'en') => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMs = now.getTime() - date.getTime()
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60))

    if (diffInDays > 0) {
      return locale === 'ar' 
        ? `منذ ${diffInDays} ${diffInDays === 1 ? 'يوم' : 'أيام'}`
        : `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`
    } else if (diffInHours > 0) {
      return locale === 'ar'
        ? `منذ ${diffInHours} ${diffInHours === 1 ? 'ساعة' : 'ساعات'}`
        : `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`
    } else if (diffInMinutes > 0) {
      return locale === 'ar'
        ? `منذ ${diffInMinutes} ${diffInMinutes === 1 ? 'دقيقة' : 'دقائق'}`
        : `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`
    } else {
      return locale === 'ar' ? 'الآن' : 'just now'
    }
  }

  return {
    data,
    isLoading,
    error,
    refreshData,
    formatCurrency,
    formatNumber,
    formatPercentage,
    formatDate,
    formatRelativeTime,
  }
}