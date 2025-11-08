'use client'

import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/hooks/useI18n'

interface StatCardProps {
  title: string
  value: number | string
  change?: number
  icon: React.ComponentType<{ className?: string }>
  color: string
  isCurrency?: boolean
  isPercentage?: boolean
  subtitle?: string
  badge?: {
    text: string
    variant?: 'default' | 'secondary' | 'destructive' | 'outline'
  }
  description?: string
  formatValue?: (value: number | string) => string
}

export function DashboardStatCard({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  color,
  isCurrency = false,
  isPercentage = false,
  subtitle,
  badge,
  description,
  formatValue
}: StatCardProps) {
  const { t } = useTranslation(['dashboard', 'common'])
  const { isRTL } = useI18n()

  const getTrendIcon = () => {
    if (change === undefined || change === 0) return <Minus className="h-3 w-3" />
    return change > 0 ? (
      <TrendingUp className="h-3 w-3 text-green-500" />
    ) : (
      <TrendingDown className="h-3 w-3 text-red-500" />
    )
  }

  const getTrendColor = () => {
    if (change === undefined || change === 0) return 'text-muted-foreground'
    return change > 0 ? 'text-green-500' : 'text-red-500'
  }

  const formatDisplayValue = () => {
    if (formatValue) return formatValue(value)
    if (typeof value === 'string') return value
    if (isCurrency) {
      return new Intl.NumberFormat(isRTL ? 'ar-SA' : 'en-US', {
        style: 'currency',
        currency: 'SAR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(value)
    }
    if (isPercentage) {
      return new Intl.NumberFormat(isRTL ? 'ar-SA' : 'en-US', {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(value / 100)
    }
    return new Intl.NumberFormat(isRTL ? 'ar-SA' : 'en-US').format(value)
  }

  return (
    <Card className="stat-card card-hover">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="flex items-center gap-2">
          {badge && (
            <Badge variant={badge.variant || 'secondary'} className="text-xs">
              {badge.text}
            </Badge>
          )}
          <Icon className={cn('h-4 w-4', color)} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="text-2xl font-bold tracking-tight">
            {formatDisplayValue()}
          </div>
          
          {change !== undefined && (
            <div className="flex items-center text-xs">
              {getTrendIcon()}
              <span className={cn('ml-1', getTrendColor())}>
                {change > 0 ? '+' : ''}{Math.abs(change).toFixed(1)}%
              </span>
              <span className="ml-1 text-muted-foreground">
                {t('dashboard:fromLastMonth')}
              </span>
            </div>
          )}

          {subtitle && (
            <p className="text-xs text-muted-foreground">
              {subtitle}
            </p>
          )}

          {description && (
            <p className="text-xs text-muted-foreground border-t pt-2">
              {description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Specialized stat cards for different metrics
export function StudentStatCard({ count, growth }: { count: number; growth?: number }) {
  const { t } = useTranslation(['dashboard'])
  
  return (
    <DashboardStatCard
      title={t('dashboard:totalStudents')}
      value={count}
      change={growth}
      icon={({ className }) => (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
        </svg>
      )}
      color="text-blue-500"
      badge={{ text: t('dashboard:active'), variant: 'secondary' }}
    />
  )
}

export function RevenueStatCard({ amount, growth }: { amount: number; growth?: number }) {
  const { t } = useTranslation(['dashboard'])
  
  return (
    <DashboardStatCard
      title={t('dashboard:totalRevenue')}
      value={amount}
      change={growth}
      icon={({ className }) => (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
        </svg>
      )}
      color="text-green-500"
      isCurrency
      subtitle={t('dashboard:thisMonth')}
    />
  )
}

export function CourseStatCard({ count }: { count: number }) {
  const { t } = useTranslation(['dashboard'])
  
  return (
    <DashboardStatCard
      title={t('dashboard:totalCourses')}
      value={count}
      icon={({ className }) => (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      )}
      color="text-purple-500"
      badge={{ text: t('dashboard:available'), variant: 'outline' }}
    />
  )
}

export function TeacherStatCard({ count }: { count: number }) {
  const { t } = useTranslation(['dashboard'])
  
  return (
    <DashboardStatCard
      title={t('dashboard:totalTeachers')}
      value={count}
      icon={({ className }) => (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      )}
      color="text-orange-500"
      badge={{ text: t('dashboard:active'), variant: 'secondary' }}
    />
  )
}