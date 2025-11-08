'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
    variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link'
  }
  className?: string
}

export function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  action, 
  className 
}: EmptyStateProps) {
  return (
    <div className={cn('flex items-center justify-center p-8', className)}>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          {Icon && (
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Icon className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <CardTitle className="text-xl">{title}</CardTitle>
          {description && (
            <CardDescription className="text-base">
              {description}
            </CardDescription>
          )}
        </CardHeader>
        {action && (
          <CardContent className="text-center">
            <Button 
              onClick={action.onClick}
              variant={action.variant || 'default'}
            >
              {action.label}
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  )
}

// Specialized empty states for common use cases
interface SimpleEmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>
  title: string
  description?: string
  className?: string
}

export function SimpleEmptyState({ 
  icon: Icon, 
  title, 
  description, 
  className 
}: SimpleEmptyStateProps) {
  return (
    <div className={cn('text-center py-8', className)}>
      {Icon && (
        <Icon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
      )}
      <h3 className="text-lg font-semibold text-foreground mb-2">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          {description}
        </p>
      )}
    </div>
  )
}