import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | string | null | undefined, currency: string = 'USD'): string {
  if (amount === null || amount === undefined) return '-'
  
  try {
    const numValue = typeof amount === 'string' ? parseFloat(amount) : amount
    
    if (isNaN(numValue)) {
      return '-'
    }
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(numValue)
  } catch (error) {
    console.warn('Invalid currency value:', amount, error)
    return '-'
  }
}

export function formatNumber(num: number | string | null | undefined): string {
  if (num === null || num === undefined) return '-'
  
  try {
    const numValue = typeof num === 'string' ? parseFloat(num) : num
    
    if (isNaN(numValue)) {
      return '-'
    }
    
    return new Intl.NumberFormat('en-US').format(numValue)
  } catch (error) {
    console.warn('Invalid number value:', num, error)
    return '-'
  }
}

export function formatDate(date: string | Date | null | undefined, formatString?: string): string {
  if (!date) return '-'
  
  try {
    const dateObj = date instanceof Date ? date : new Date(date)
    
    if (isNaN(dateObj.getTime())) {
      return '-'
    }

    if (formatString) {
      // For advanced date formatting, we'd need a library like date-fns
      // For now, return ISO format for detailed formatting
      return dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }
    
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(dateObj)
  } catch (error) {
    console.warn('Invalid date value:', date, error)
    return '-'
  }
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  
  try {
    const dateObj = date instanceof Date ? date : new Date(date)
    
    if (isNaN(dateObj.getTime())) {
      return '-'
    }
    
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dateObj)
  } catch (error) {
    console.warn('Invalid date value:', date, error)
    return '-'
  }
}
