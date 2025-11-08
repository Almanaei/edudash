import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  className?: string
  size?: 'sm' | 'default' | 'lg'
}

export function LoadingSpinner({ className, size = 'default' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-3 w-3',
    default: 'h-4 w-4',
    lg: 'h-6 w-6'
  }

  return (
    <Loader2
      data-testid="loading-spinner"
      role="status"
      aria-label="Loading"
      className={cn(
        'animate-spin',
        sizeClasses[size],
        className
      )}
    />
  )
}