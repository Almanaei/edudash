'use client'

import { useTranslation } from 'react-i18next'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { TrendingUp, CreditCard, FileText } from 'lucide-react'


interface FinancialNavProps {
  className?: string
}

const financialNavItems = [
  {
    title: 'overview',
    href: '/dashboard/financial',
    icon: TrendingUp,
  },
  {
    title: 'payments',
    href: '/dashboard/financial/payments',
    icon: CreditCard,
  },
  {
    title: 'invoices',
    href: '/dashboard/financial/invoices',
    icon: FileText,
  },
]

export function FinancialNav({ className }: FinancialNavProps) {
  const { t } = useTranslation('financial')
  const pathname = usePathname()

  return (
    <div className={cn('flex items-center space-x-1 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border rounded-lg p-1', className)}>
      {financialNavItems.map((item) => {
        const Icon = item.icon
        const isActive = pathname === item.href
        
        return (
          <Link key={item.href} href={item.href}>
            <Button
              variant={isActive ? 'secondary' : 'ghost'}
              size="sm"
              className={cn(
                'flex items-center gap-2 transition-colors',
                isActive && 'bg-secondary text-secondary-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              {t(item.title)}
            </Button>
          </Link>
        )
      })}
    </div>
  )
}