'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { ChevronRight, Home } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/hooks/useI18n'

interface BreadcrumbProps {
  className?: string
  customBreadcrumbs?: Array<{
    title: string
    href?: string
  }>
}

export function Breadcrumb({ className, customBreadcrumbs }: BreadcrumbProps) {
  const { t } = useTranslation(['dashboard', 'students', 'courses', 'teachers', 'financial', 'common'])
  const pathname = usePathname()
  const { isRTL } = useI18n()

  const generateBreadcrumbs = () => {
    if (customBreadcrumbs) {
      return [
        { title: t('dashboard:overview'), href: '/dashboard' },
        ...customBreadcrumbs
      ]
    }

    const segments = pathname.split('/').filter(Boolean)
    const breadcrumbs = []

    // Always start with dashboard
    breadcrumbs.push({ title: t('dashboard:overview'), href: '/dashboard' })

    if (segments.length > 1) {
      let currentPath = ''
      
      segments.slice(1).forEach((segment, index) => {
        currentPath += `/${segment}`
        const fullPath = `/dashboard${currentPath}`
        
        let title = segment
        
        // Map common routes to translated titles
        switch (segment) {
          case 'students':
            title = t('dashboard:students')
            break
          case 'courses':
            title = t('dashboard:courses')
            break
          case 'teachers':
            title = t('dashboard:teachers')
            break
          case 'financial':
            title = t('dashboard:financial')
            break
          case 'reports':
            title = t('dashboard:reports')
            break
          case 'settings':
            title = t('common:settings')
            break
          case 'add':
            title = t('common:add')
            break
          case 'edit':
            title = t('common:edit')
            break
          default:
            // Capitalize first letter
            title = segment.charAt(0).toUpperCase() + segment.slice(1)
        }

        // Don't add href for the last item (current page)
        const isLast = index === segments.length - 2
        breadcrumbs.push({
          title,
          href: isLast ? undefined : fullPath
        })
      })
    }

    return breadcrumbs
  }

  const breadcrumbs = generateBreadcrumbs()

  if (breadcrumbs.length <= 1) {
    return null
  }

  const ChevronIcon = isRTL ? (
    <ChevronRight className="h-4 w-4 rotate-180" />
  ) : (
    <ChevronRight className="h-4 w-4" />
  )

  return (
    <nav className={cn('flex items-center space-x-1 text-sm text-muted-foreground', className)}>
      <Home className="h-4 w-4" />
      
      {breadcrumbs.map((crumb, index) => (
        <div key={index} className="flex items-center">
          {index > 0 && (
            <span className={cn('mx-2', isRTL && 'rotate-180')}>
              {ChevronIcon}
            </span>
          )}
          
          {crumb.href ? (
            <Link 
              href={crumb.href}
              className="hover:text-foreground transition-colors"
            >
              {crumb.title}
            </Link>
          ) : (
            <span className="text-foreground font-medium">
              {crumb.title}
            </span>
          )}
        </div>
      ))}
    </nav>
  )
}