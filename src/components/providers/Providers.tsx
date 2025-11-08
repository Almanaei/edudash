'use client'

import { useEffect, useState } from 'react'
import { SessionProvider } from 'next-auth/react'
import { ThemeProvider } from 'next-themes'
import { Toaster } from '@/components/ui/sonner'
import { useAppStore } from '@/lib/store/useAppStore'
import { ClientStoreInitializer } from './ClientStoreInitializer'
import { I18nProvider } from './I18nProvider'
import { ServiceWorkerCleaner } from '@/components/ServiceWorkerCleaner'

interface ProvidersProps {
  children: React.ReactNode
}

export function Providers({ children }: ProvidersProps) {
  const { language, theme } = useAppStore()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (isClient && typeof document !== 'undefined') {
      // Initialize language and theme from store
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
      document.documentElement.lang = language
      
      if (theme === 'dark') {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
    }
  }, [language, theme, isClient])

  return (
    <SessionProvider>
      <ClientStoreInitializer>
        <I18nProvider>
          <ServiceWorkerCleaner />
          <ThemeProvider
            attribute="class"
            defaultTheme={theme}
            enableSystem={false}
            storageKey="edudash-theme"
          >
            <div className="min-h-screen bg-background font-sans antialiased">
              {children}
            </div>
            {isClient && (
              <Toaster 
                position={language === 'ar' ? 'top-left' : 'top-right'}
                richColors
                closeButton
              />
            )}
          </ThemeProvider>
        </I18nProvider>
      </ClientStoreInitializer>
    </SessionProvider>
  )
}