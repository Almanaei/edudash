'use client'

import { useEffect } from 'react'

interface ClientStoreInitializerProps {
  children: React.ReactNode
}

export function ClientStoreInitializer({ children }: ClientStoreInitializerProps) {
  useEffect(() => {
    // Ensure we're on the client side for any store operations
    // The store will automatically rehydrate from localStorage
  }, [])

  return <>{children}</>
}