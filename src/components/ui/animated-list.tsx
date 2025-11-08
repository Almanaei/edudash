'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { ChevronRight } from 'lucide-react'

interface AnimatedListProps<T> {
  items: T[]
  renderItem: (item: T, index: number) => React.ReactNode
  keyExtractor: (item: T, index: number) => string
  className?: string
  itemClassName?: string
  animation?: 'fade' | 'slide' | 'scale' | 'stagger'
  direction?: 'up' | 'down' | 'left' | 'right'
  delay?: number
  staggerDelay?: number
  isLoading?: boolean
  loadingItems?: number
  emptyState?: React.ReactNode
  showSeparators?: boolean
  onItemClick?: (item: T, index: number) => void
}

const AnimatedList = <T,>({
  items,
  renderItem,
  keyExtractor,
  className,
  itemClassName,
  animation = 'fade',
  direction = 'up',
  delay = 0,
  staggerDelay = 100,
  isLoading = false,
  loadingItems = 3,
  emptyState,
  showSeparators = false,
  onItemClick,
}: AnimatedListProps<T>) => {
  const [visibleItems, setVisibleItems] = React.useState<Set<string>>(new Set())

  const getAnimationClasses = (index: number, isVisible: boolean) => {
    const baseClasses = 'transition-all duration-500 ease-out'
    
    if (!isVisible) {
      switch (animation) {
        case 'slide':
          return cn(baseClasses, {
            'translate-y-4 opacity-0': direction === 'up',
            '-translate-y-4 opacity-0': direction === 'down',
            'translate-x-4 opacity-0': direction === 'left',
            '-translate-x-4 opacity-0': direction === 'right',
          })
        case 'scale':
          return cn(baseClasses, 'scale-95 opacity-0')
        case 'stagger':
          return cn(baseClasses, 'translate-y-2 opacity-0')
        default:
          return cn(baseClasses, 'opacity-0')
      }
    }

    return cn(baseClasses, 'translate-y-0 translate-x-0 scale-100 opacity-100')
  }

  React.useEffect(() => {
    if (isLoading || items.length === 0) return

    const timeouts: NodeJS.Timeout[] = []

    items.forEach((item, index) => {
      const itemKey = keyExtractor(item, index)
      const itemDelay = delay + (animation === 'stagger' ? index * staggerDelay : 0)

      const timeout = setTimeout(() => {
        setVisibleItems(prev => new Set([...prev, itemKey]))
      }, itemDelay)

      timeouts.push(timeout)
    })

    return () => {
      timeouts.forEach(timeout => clearTimeout(timeout))
    }
  }, [items, keyExtractor, animation, delay, staggerDelay, isLoading])

  const LoadingItem = ({ index }: { index: number }) => (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-muted p-4 space-y-3',
        itemClassName
      )}
      style={{ animationDelay: `${index * 150}ms` }}
    >
      <div className="h-4 bg-muted-foreground/20 rounded w-3/4" />
      <div className="h-3 bg-muted-foreground/10 rounded w-1/2" />
    </div>
  )

  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        {Array.from({ length: loadingItems }, (_, i) => (
          <LoadingItem key={`loading-${i}`} index={i} />
        ))}
      </div>
    )
  }

  if (items.length === 0 && emptyState) {
    return <div className={className}>{emptyState}</div>
  }

  return (
    <div className={cn('space-y-2', className)}>
      {items.map((item, index) => {
        const itemKey = keyExtractor(item, index)
        const isVisible = visibleItems.has(itemKey)
        const isClickable = onItemClick !== undefined

        return (
          <React.Fragment key={itemKey}>
            <div
              className={cn(
                getAnimationClasses(index, isVisible),
                isClickable && 'cursor-pointer hover:bg-muted/50 rounded-lg transition-colors',
                itemClassName
              )}
              onClick={isClickable ? () => onItemClick(item, index) : undefined}
            >
              <div className={cn('relative', isClickable && 'flex items-center justify-between')}>
                {renderItem(item, index)}
                {isClickable && (
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                )}
              </div>
            </div>
            
            {showSeparators && index < items.length - 1 && (
              <div className="border-t border-muted" />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// Specialized components for common use cases
interface StaticListProps extends Omit<AnimatedListProps<any>, 'keyExtractor'> {
  items: Array<{ id: string; [key: string]: any }>
}

const StaticAnimatedList: React.FC<StaticListProps> = ({ items, ...props }) => {
  return (
    <AnimatedList
      {...props}
      items={items}
      keyExtractor={(item) => item.id}
    />
  )
}

// Hook for managing list animations
const useAnimatedList = <T,>(items: T[], options?: {
  animation?: AnimatedListProps<T>['animation']
  delay?: number
  staggerDelay?: number
}) => {
  const [animatedItems, setAnimatedItems] = React.useState<T[]>([])
  const [isAnimating, setIsAnimating] = React.useState(false)

  const { animation = 'stagger', delay = 0, staggerDelay = 100 } = options || {}

  React.useEffect(() => {
    if (items.length === 0) {
      setAnimatedItems([])
      return
    }

    setIsAnimating(true)
    setAnimatedItems([])

    const timeouts: NodeJS.Timeout[] = []

    items.forEach((item, index) => {
      const itemDelay = delay + (animation === 'stagger' ? index * staggerDelay : 0)

      const timeout = setTimeout(() => {
        setAnimatedItems(prev => [...prev, item])
        
        if (index === items.length - 1) {
          setIsAnimating(false)
        }
      }, itemDelay)

      timeouts.push(timeout)
    })

    return () => {
      timeouts.forEach(timeout => clearTimeout(timeout))
      setIsAnimating(false)
    }
  }, [items, animation, delay, staggerDelay])

  return { animatedItems, isAnimating }
}

export { AnimatedList, StaticAnimatedList, useAnimatedList }
export type { AnimatedListProps }