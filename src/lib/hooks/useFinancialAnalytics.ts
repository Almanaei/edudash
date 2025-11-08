import { useState, useEffect, useCallback } from 'react'

export interface FinancialOverview {
  totalRevenue: number
  totalEnrollments: number
  pendingAmount: number
  failedAmount: number
  averageRevenuePerStudent: number
}

export interface MonthlyRevenue {
  month: number
  revenue: number
  enrollments: number
  monthName: string
  monthNameAr: string
}

export interface PaymentStatusData {
  status: string
  amount: number
  count: number
}

export interface FeeStatusSummary {
  [key: string]: {
    count: number
    totalAmount: number
  }
}

export interface CourseRevenue {
  id: string
  name: string
  nameAr: string
  fee: number
  enrollments: number
  totalRevenue: number
}

export interface FinancialAnalytics {
  overview: FinancialOverview
  monthlyRevenue: MonthlyRevenue[]
  paymentStatusData: PaymentStatusData[]
  feeStatusSummary: FeeStatusSummary
  courseRevenue: CourseRevenue[]
  period: string
  year: number
}

interface UseFinancialAnalyticsProps {
  period?: string
  year?: number
}

export function useFinancialAnalytics({ 
  period = 'month', 
  year = new Date().getFullYear() 
}: UseFinancialAnalyticsProps = {}) {
  const [data, setData] = useState<FinancialAnalytics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      const params = new URLSearchParams({
        period,
        year: year.toString(),
      })

      const response = await fetch(`/api/analytics/financial?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch financial analytics')
      }

      const analyticsData = await response.json()
      setData(analyticsData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [period, year])

  const refreshData = () => {
    fetchAnalytics()
  }

  useEffect(() => {
    fetchAnalytics()
  }, [period, year, fetchAnalytics])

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

  // Calculate revenue growth
  const calculateGrowth = (currentMonth: number, previousMonth: number) => {
    if (previousMonth === 0) return 100
    return ((currentMonth - previousMonth) / previousMonth) * 100
  }

  // Get current month data
  const currentMonthData = data?.monthlyRevenue.find(
    month => month.month === new Date().getMonth() + 1
  )

  // Get previous month data
  const previousMonthData = data?.monthlyRevenue.find(
    month => month.month === new Date().getMonth()
  )

  // Calculate revenue growth percentage
  const revenueGrowth = currentMonthData && previousMonthData 
    ? calculateGrowth(currentMonthData.revenue, previousMonthData.revenue)
    : 0

  // Calculate enrollment growth percentage
  const enrollmentGrowth = currentMonthData && previousMonthData 
    ? calculateGrowth(currentMonthData.enrollments, previousMonthData.enrollments)
    : 0

  return {
    data,
    isLoading,
    error,
    refreshData,
    formatCurrency,
    formatNumber,
    revenueGrowth,
    enrollmentGrowth,
    currentMonthData,
    previousMonthData,
  }
}