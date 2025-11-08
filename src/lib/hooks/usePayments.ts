import { useState, useEffect, useCallback } from 'react'

export interface Payment {
  id: string
  studentId: string
  amount: number
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'CREDIT_CARD' | 'CHEQUE' | 'ONLINE'
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED'
  description: string
  paymentDate: string
  receiptNumber: string
  createdAt: string
  updatedAt: string
  student: {
    id: string
    name: string
    email: string
    phone?: string
    enrollments: {
      course: {
        id: string
        name: string
        nameAr: string
        fee: number
      }
    }[]
  }
}

export interface PaymentFilters {
  status?: string
  method?: string  // Keep this as 'method' for API compatibility, but it maps to paymentMethod in DB
  studentId?: string
  courseId?: string
  startDate?: string
  endDate?: string
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  page?: number
  limit?: number
}

export interface PaymentSummary {
  totalAmount: number
  statusBreakdown: {
    status: string
    count: number
    amount: number
  }[]
  methodBreakdown: {
    method: string
    count: number
    amount: number
  }[]
}

export interface PaymentsResponse {
  payments: Payment[]
  pagination: {
    currentPage: number
    totalPages: number
    totalCount: number
    limit: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
  summary: PaymentSummary
}

export function usePayments(initialFilters: PaymentFilters = {}) {
  const [data, setData] = useState<PaymentsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<PaymentFilters>(initialFilters)

  const fetchPayments = useCallback(async (newFilters?: PaymentFilters) => {
    setIsLoading(true)
    setError(null)

    try {
      const queryFilters = { ...filters, ...newFilters }
      const searchParams = new URLSearchParams()

      // Add filters to search params
      Object.entries(queryFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.append(key, value.toString())
        }
      })

      const response = await fetch(`/api/payments?${searchParams.toString()}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch payments')
      }

      const result = await response.json()
      setData(result)
      
      if (newFilters) {
        setFilters(queryFilters)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [filters])

  const updateFilters = useCallback((newFilters: Partial<PaymentFilters>) => {
    const updatedFilters = { ...filters, ...newFilters }
    setFilters(updatedFilters)
    fetchPayments(updatedFilters)
  }, [filters, fetchPayments])

  const refreshPayments = useCallback(() => {
    fetchPayments()
  }, [fetchPayments])

  const updatePayment = useCallback(async (paymentId: string, updates: Partial<Payment>) => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/payments/${paymentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })

      if (!response.ok) {
        throw new Error('Failed to update payment')
      }

      // Refresh the payments list
      await fetchPayments()
      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payment')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [fetchPayments])

  const deletePayment = useCallback(async (paymentId: string) => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/payments/${paymentId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete payment')
      }

      // Refresh the payments list
      await fetchPayments()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete payment')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [fetchPayments])

  const createPayment = useCallback(async (paymentData: {
    studentId: string
    amount: number
    method: string
    description?: string
    courseId?: string
  }) => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
      })

      if (!response.ok) {
        throw new Error('Failed to create payment')
      }

      // Refresh the payments list
      await fetchPayments()
      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create payment')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [fetchPayments])

  // Format currency based on locale
  const formatCurrency = useCallback((amount: number, locale = 'en-US') => {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: locale === 'ar-SA' ? 'SAR' : 'USD',
    }).format(amount)
  }, [])

  // Format date based on locale
  const formatDate = useCallback((date: string, locale = 'en-US') => {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date))
  }, [])

  // Load initial data
  useEffect(() => {
    fetchPayments()
  }, [fetchPayments])

  return {
    data,
    isLoading,
    error,
    filters,
    updateFilters,
    refreshPayments,
    updatePayment,
    deletePayment,
    createPayment,
    formatCurrency,
    formatDate,
  }
}