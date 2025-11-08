import { useState, useEffect } from 'react'

// Mock data for dashboard
const mockData = {
  overview: {
    totalStudents: 1234,
    totalCourses: 45,
    totalTeachers: 67,
    activeEnrollments: 890,
    currentMonthRevenue: 125000,
    previousMonthRevenue: 115000,
    currentMonthEnrollments: 156,
    previousMonthEnrollments: 142,
    revenueGrowth: 8.7,
    enrollmentGrowth: 9.9,
    pendingPayments: 15
  },
  recentActivities: [
    {
      type: 'student',
      id: '1',
      name: 'Ahmed Mohammed',
      nameAr: 'أحمد محمد',
      createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
      action: 'created'
    },
    {
      type: 'course',
      id: '2',
      name: 'Mathematics Advanced',
      nameAr: 'الرياضيات المتقدمة',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
      action: 'created'
    },
    {
      type: 'enrollment',
      id: '3',
      name: 'Sara Ali',
      nameAr: 'سارة علي',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5 hours ago
      action: 'enrolled'
    }
  ],
  enrollmentTrends: [
    { month: '2024-09', monthName: 'September', monthNameAr: 'سبتمبر', count: 120 },
    { month: '2024-10', monthName: 'October', monthNameAr: 'أكتوبر', count: 135 },
    { month: '2024-11', monthName: 'November', monthNameAr: 'نوفمبر', count: 142 },
    { month: '2024-12', monthName: 'December', monthNameAr: 'ديسمبر', count: 156 },
  ],
  revenueTrends: [
    { month: '2024-09', monthName: 'September', monthNameAr: 'سبتمبر', revenue: 95000 },
    { month: '2024-10', monthName: 'October', monthNameAr: 'أكتوبر', revenue: 108000 },
    { month: '2024-11', monthName: 'November', monthNameAr: 'نوفمبر', revenue: 115000 },
    { month: '2024-12', monthName: 'December', monthNameAr: 'ديسمبر', revenue: 125000 },
  ],
  upcomingCourses: [
    {
      id: '1',
      name: 'Physics Fundamentals',
      nameAr: 'أساسيات الفيزياء',
      startDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(), // 1 week from now
      endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 37).toISOString(), // 5 weeks from now
      _count: { enrollments: 23 }
    },
    {
      id: '2',
      name: 'Chemistry Basics',
      nameAr: 'أساسيات الكيمياء',
      startDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString(), // 2 weeks from now
      endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 44).toISOString(), // 6 weeks from now
      _count: { enrollments: 31 }
    }
  ],
  topCourses: [
    {
      id: '1',
      name: 'Mathematics Advanced',
      nameAr: 'الرياضيات المتقدمة',
      fee: 1500,
      _count: { enrollments: 45 }
    },
    {
      id: '2',
      name: 'English Literature',
      nameAr: 'الأدب الإنجليزي',
      fee: 1200,
      _count: { enrollments: 38 }
    }
  ]
}

interface UseDashboardOverviewProps {
  period?: string
}

export function useDashboardOverview({ period = 'month' }: UseDashboardOverviewProps = {}) {
  const [data] = useState(mockData)
  const [isLoading, setIsLoading] = useState(true)
  const [error] = useState<string | null>(null)

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [period])

  const refreshData = () => {
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
    }, 500)
  }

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