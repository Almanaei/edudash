import { useState, useEffect, useCallback } from 'react'

export interface InvoiceItem {
  id: string
  description: string
  descriptionAr?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  courseId?: string
  course?: {
    id: string
    name: string
    nameAr: string
    fee: number
    courseCode: string
  }
}

export interface Invoice {
  id: string
  invoiceNumber: string
  issueDate: string
  dueDate: string
  subtotal: number
  taxRate: number
  taxAmount: number
  discountAmount: number
  totalAmount: number
  status: 'DRAFT' | 'SENT' | 'VIEWED' | 'PAID' | 'OVERDUE' | 'CANCELLED'
  notes?: string
  notesAr?: string
  termsConditions?: string
  termsConditionsAr?: string
  createdAt: string
  updatedAt: string
  student: {
    id: string
    name: string
    nameAr?: string
    email: string
    phone?: string
    studentId: string
    address?: string
    addressAr?: string
  }
  items: InvoiceItem[]
  payments: {
    id: string
    amount: number
    paymentDate: string
    status: string
    paymentMethod: string
    receiptNumber?: string
  }[]
}

export interface InvoiceFilters {
  status?: string
  studentId?: string
  startDate?: string
  endDate?: string
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  page?: number
  limit?: number
}

export interface InvoiceSummary {
  totalAmount: number
  paidAmount: number
  pendingAmount: number
  statusBreakdown: {
    status: string
    count: number
    amount: number
  }[]
}

export interface InvoicesResponse {
  invoices: Invoice[]
  pagination: {
    currentPage: number
    totalPages: number
    totalCount: number
    limit: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
  summary: InvoiceSummary
}

export function useInvoices(initialFilters: InvoiceFilters = {}) {
  const [data, setData] = useState<InvoicesResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<InvoiceFilters>(initialFilters)

  const fetchInvoices = useCallback(async (newFilters?: InvoiceFilters) => {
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

      const response = await fetch(`/api/invoices?${searchParams.toString()}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch invoices')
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

  const updateFilters = useCallback((newFilters: Partial<InvoiceFilters>) => {
    const updatedFilters = { ...filters, ...newFilters }
    setFilters(updatedFilters)
    fetchInvoices(updatedFilters)
  }, [filters, fetchInvoices])

  const refreshInvoices = useCallback(() => {
    fetchInvoices()
  }, [fetchInvoices])

  const updateInvoice = useCallback(async (invoiceId: string, updates: Partial<Invoice>) => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })

      if (!response.ok) {
        throw new Error('Failed to update invoice')
      }

      // Refresh the invoices list
      await fetchInvoices()
      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update invoice')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [fetchInvoices])

  const deleteInvoice = useCallback(async (invoiceId: string) => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete invoice')
      }

      // Refresh the invoices list
      await fetchInvoices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete invoice')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [fetchInvoices])

  const createInvoice = useCallback(async (invoiceData: {
    studentId: string
    items: {
      description: string
      descriptionAr?: string
      quantity: number
      unitPrice: number
      courseId?: string
    }[]
    notes?: string
    dueDate?: string
    taxRate?: number
    discountAmount?: number
  }) => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invoiceData),
      })

      if (!response.ok) {
        throw new Error('Failed to create invoice')
      }

      // Refresh the invoices list
      await fetchInvoices()
      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invoice')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [fetchInvoices])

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
    }).format(new Date(date))
  }, [])

  // Load initial data
  useEffect(() => {
    fetchInvoices()
  }, [fetchInvoices])

  return {
    data,
    isLoading,
    error,
    filters,
    updateFilters,
    refreshInvoices,
    updateInvoice,
    deleteInvoice,
    createInvoice,
    formatCurrency,
    formatDate,
  }
}