'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MoreHorizontal, ExternalLink, TrendingUp, TrendingDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface EnhancedCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string
  subtitle?: string
  description?: string
  value?: string | number
  previousValue?: string | number
  trend?: 'up' | 'down' | 'neutral'
  trendPercentage?: number
  status?: 'success' | 'warning' | 'error' | 'info' | 'default'
  icon?: React.ReactNode
  actions?: Array<{
    label: string
    onClick: () => void
    icon?: React.ReactNode
  }>
  href?: string
  isLoading?: boolean
  variant?: 'default' | 'stats' | 'metric' | 'interactive'
  size?: 'sm' | 'md' | 'lg'
}

const EnhancedCard = React.forwardRef<HTMLDivElement, EnhancedCardProps>(
  ({ 
    className, 
    title, 
    subtitle,
    description, 
    value, 
    previousValue,
    trend,
    trendPercentage,
    status = 'default',
    icon,
    actions,
    href,
    isLoading = false,
    variant = 'default',
    size = 'md',
    children,
    ...props 
  }, ref) => {
    const cardClasses = cn(
      'group relative transition-all duration-200',
      {
        'hover:shadow-lg hover:-translate-y-1 cursor-pointer': href || variant === 'interactive',
        'bg-green-50 border-green-200 dark:bg-green-950/30': status === 'success',
        'bg-yellow-50 border-yellow-200 dark:bg-yellow-950/30': status === 'warning',
        'bg-red-50 border-red-200 dark:bg-red-950/30': status === 'error',
        'bg-blue-50 border-blue-200 dark:bg-blue-950/30': status === 'info',
        'animate-pulse': isLoading,
      },
      className
    )

    const sizeClasses = {
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-6'
    }

    const ContentWrapper = href ? 'a' : 'div'
    const contentProps = href ? { href, target: '_blank', rel: 'noopener noreferrer' } : {}

    return (
      <Card ref={ref} className={cardClasses} {...props}>
        <ContentWrapper {...contentProps} className={href ? 'block' : ''}>
          <CardHeader className={cn('flex flex-row items-center justify-between space-y-0', sizeClasses[size])}>
            <div className="flex items-center space-x-2">
              {icon && (
                <div className={cn(
                  'flex items-center justify-center rounded-lg',
                  size === 'sm' ? 'h-8 w-8' : size === 'md' ? 'h-10 w-10' : 'h-12 w-12',
                  {
                    'bg-green-100 text-green-600 dark:bg-green-900/50': status === 'success',
                    'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/50': status === 'warning',
                    'bg-red-100 text-red-600 dark:bg-red-900/50': status === 'error',
                    'bg-blue-100 text-blue-600 dark:bg-blue-900/50': status === 'info',
                    'bg-muted text-muted-foreground': status === 'default',
                  }
                )}>
                  {icon}
                </div>
              )}
              <div>
                {title && (
                  <CardTitle className={cn(
                    'font-semibold',
                    size === 'sm' ? 'text-sm' : size === 'md' ? 'text-base' : 'text-lg'
                  )}>
                    {title}
                  </CardTitle>
                )}
                {subtitle && (
                  <CardDescription className={cn(
                    size === 'sm' ? 'text-xs' : 'text-sm'
                  )}>
                    {subtitle}
                  </CardDescription>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {href && <ExternalLink className="h-4 w-4 opacity-50 group-hover:opacity-100" />}
              
              {actions && actions.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {actions.map((action, index) => (
                      <React.Fragment key={index}>
                        <DropdownMenuItem onClick={action.onClick}>
                          {action.icon && <span className="mr-2">{action.icon}</span>}
                          {action.label}
                        </DropdownMenuItem>
                        {index < actions.length - 1 && <DropdownMenuSeparator />}
                      </React.Fragment>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </CardHeader>

          {(value !== undefined || description || children) && (
            <CardContent className={cn('pt-0', sizeClasses[size])}>
              {variant === 'stats' && value !== undefined && (
                <div className="space-y-2">
                  <div className="text-2xl font-bold">{value}</div>
                  {trend && trendPercentage !== undefined && (
                    <div className="flex items-center space-x-1">
                      {trend === 'up' ? (
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      ) : trend === 'down' ? (
                        <TrendingDown className="h-4 w-4 text-red-600" />
                      ) : null}
                      <span
                        className={cn(
                          'text-sm font-medium',
                          trend === 'up' ? 'text-green-600' : 
                          trend === 'down' ? 'text-red-600' : 
                          'text-muted-foreground'
                        )}
                      >
                        {trendPercentage > 0 ? '+' : ''}{trendPercentage}%
                      </span>
                      {previousValue && (
                        <span className="text-xs text-muted-foreground">
                          from {previousValue}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {description && variant !== 'stats' && (
                <CardDescription>{description}</CardDescription>
              )}

              {children}
            </CardContent>
          )}
        </ContentWrapper>
      </Card>
    )
  }
)

EnhancedCard.displayName = 'EnhancedCard'

export { EnhancedCard }
export type { EnhancedCardProps }