'use client'

import { useEffect, useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/lib/i18n'

interface I18nProviderProps {
  children: React.ReactNode
}

export function I18nProvider({ children }: I18nProviderProps) {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    // Ensure i18n is properly initialized on client side
    if (!i18n.isInitialized) {
      i18n.init().then(() => {
        setIsReady(true)
      })
    } else {
      setIsReady(true)
    }
  }, [])

  if (!isReady) {
    return <div>Loading translations...</div>
  }

  return (
    <I18nextProvider i18n={i18n}>
      {children}
    </I18nextProvider>
  )
}