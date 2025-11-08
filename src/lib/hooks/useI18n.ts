'use client'

import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'

export function useI18n() {
  const { t, i18n } = useTranslation()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  const changeLanguage = (language: 'en' | 'ar') => {
    i18n.changeLanguage(language)
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', language)
    }
    
    // Update document direction and lang attribute
    if (typeof document !== 'undefined') {
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
      document.documentElement.lang = language
    }
  }

  // Get language with fallback for SSR
  const currentLanguage = isClient ? i18n.language : 'en'
  const isRTL = currentLanguage === 'ar'

  useEffect(() => {
    if (isClient && typeof document !== 'undefined') {
      // Set initial direction and lang after hydration
      document.documentElement.dir = isRTL ? 'rtl' : 'ltr'
      document.documentElement.lang = currentLanguage
    }
  }, [currentLanguage, isRTL, isClient])

  return {
    t,
    language: currentLanguage as 'en' | 'ar',
    changeLanguage,
    isRTL,
    dir: isRTL ? 'rtl' : 'ltr',
    isClient
  }
}

export function formatNumber(num: number | string | null | undefined, language: 'en' | 'ar') {
  if (num === null || num === undefined) return '-'
  
  try {
    const numValue = typeof num === 'string' ? parseFloat(num) : num
    
    if (isNaN(numValue)) {
      return '-'
    }
    
    return new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-US').format(numValue)
  } catch (error) {
    console.warn('Invalid number value:', num, error)
    return '-'
  }
}

export function formatDate(date: Date | string | null | undefined, language: 'en' | 'ar') {
  if (!date) return '-'
  
  try {
    const dateObj = date instanceof Date ? date : new Date(date)
    
    // Check if the date is valid
    if (isNaN(dateObj.getTime())) {
      return '-'
    }
    
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-SA' : 'en-US').format(dateObj)
  } catch (error) {
    console.warn('Invalid date value:', date, error)
    return '-'
  }
}

export function formatDateTime(date: Date | string | null | undefined, language: 'en' | 'ar') {
  if (!date) return '-'
  
  try {
    const dateObj = date instanceof Date ? date : new Date(date)
    
    // Check if the date is valid
    if (isNaN(dateObj.getTime())) {
      return '-'
    }
    
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(dateObj)
  } catch (error) {
    console.warn('Invalid date value:', date, error)
    return '-'
  }
}

export function formatRelativeTime(date: Date | string | null | undefined, language: 'en' | 'ar') {
  if (!date) return '-'
  
  try {
    const dateObj = date instanceof Date ? date : new Date(date)
    
    // Check if the date is valid
    if (isNaN(dateObj.getTime())) {
      return '-'
    }
    
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000)
    
    if (diffInSeconds < 60) {
      return language === 'ar' ? 'الآن' : 'Just now'
    }
    
    const rtf = new Intl.RelativeTimeFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
      numeric: 'auto'
    })
    
    if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60)
      return rtf.format(-minutes, 'minute')
    }
    
    if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600)
      return rtf.format(-hours, 'hour')
    }
    
    const days = Math.floor(diffInSeconds / 86400)
    return rtf.format(-days, 'day')
  } catch (error) {
    console.warn('Invalid date value:', date, error)
    return '-'
  }
}

export function formatCurrency(amount: number | string | null | undefined, language: 'en' | 'ar', currency: string = 'SAR') {
  if (amount === null || amount === undefined) return '-'
  
  try {
    const numValue = typeof amount === 'string' ? parseFloat(amount) : amount
    
    if (isNaN(numValue)) {
      return '-'
    }
    
    return new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency,
    }).format(numValue)
  } catch (error) {
    console.warn('Invalid currency value:', amount, error)
    return '-'
  }
}