'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useSidebarCollapsed, useSidebarToggle } from '@/lib/store/useAppStore'
import { useI18n } from '@/lib/hooks/useI18n'
import { cn } from '@/lib/utils'
import { Toaster } from '@/components/ui/toast'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { status } = useSession()
  const router = useRouter()
  const collapsed = useSidebarCollapsed()
  const toggle = useSidebarToggle()
  const { isRTL } = useI18n()

  useEffect(() => {
    if (status === 'loading') return
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return null
  }

  return (
    <div className={cn('flex h-screen overflow-hidden', isRTL && 'rtl')}>
      {/* Sidebar */}
      <aside className={cn(
        'hidden md:block transition-all duration-300',
        isRTL && 'order-2'
      )}>
        <Sidebar />
      </aside>

      {/* Mobile sidebar */}
      <aside 
        className={cn(
          'fixed inset-y-0 z-50 flex w-64 flex-col transition-transform duration-300 md:hidden',
          collapsed ? '-translate-x-full' : 'translate-x-0',
          isRTL && (collapsed ? 'translate-x-full right-0' : 'translate-x-0 right-0'),
          !isRTL && 'left-0'
        )}
        id="mobile-sidebar"
      >
        <Sidebar />
      </aside>

      {/* Mobile sidebar overlay */}
      {!collapsed && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={toggle}
        />
      )}

      {/* Main content */}
      <div className={cn(
        'flex flex-1 flex-col overflow-hidden',
        isRTL && 'order-1'
      )}>
        <Header />
        
        {/* Breadcrumb */}
        <div className="border-b bg-background px-4 py-3 md:px-6">
          <Breadcrumb />
        </div>
        
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>
      <Toaster />
    </div>
  )
}