'use client'

import { useEffect } from 'react'

export function ServiceWorkerCleaner() {
  useEffect(() => {
    // Clear any existing service workers on mount
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister().then((success) => {
            if (success) {
              console.log('Service worker unregistered successfully')
            }
          }).catch((error) => {
            console.warn('Failed to unregister service worker:', error)
          })
        }
      }).catch((error) => {
        console.warn('Failed to get service worker registrations:', error)
      })
    }
  }, [])

  return null
}