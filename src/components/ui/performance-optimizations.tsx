'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

// Enhanced lazy loading with intersection observer
interface LazyComponentProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  rootMargin?: string
  threshold?: number
  className?: string
  triggerOnce?: boolean
  delay?: number
}

export const LazyComponent: React.FC<LazyComponentProps> = ({
  children,
  fallback = null,
  rootMargin = '50px',
  threshold = 0.1,
  className,
  triggerOnce = true,
  delay = 0,
}) => {
  const [isIntersecting, setIsIntersecting] = React.useState(false)
  const [shouldRender, setShouldRender] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsIntersecting(true)
          if (triggerOnce) {
            observer.unobserve(entry.target)
          }
        } else if (!triggerOnce) {
          setIsIntersecting(false)
        }
      },
      { rootMargin, threshold }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [rootMargin, threshold, triggerOnce])

  React.useEffect(() => {
    if (isIntersecting) {
      if (delay > 0) {
        const timer = setTimeout(() => setShouldRender(true), delay)
        return () => clearTimeout(timer)
      } else {
        setShouldRender(true)
      }
    } else if (!triggerOnce) {
      setShouldRender(false)
    }
  }, [isIntersecting, delay, triggerOnce])

  return (
    <div ref={ref} className={cn('min-h-[1px]', className)}>
      {shouldRender ? children : fallback}
    </div>
  )
}

// Virtualized list for large datasets
interface VirtualizedListProps<T> {
  items: T[]
  itemHeight: number
  containerHeight: number
  renderItem: (item: T, index: number) => React.ReactNode
  keyExtractor: (item: T, index: number) => string
  overscan?: number
  className?: string
  onScroll?: (scrollTop: number) => void
}

export function VirtualizedList<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  keyExtractor,
  overscan = 5,
  className,
  onScroll,
}: VirtualizedListProps<T>) {
  const [scrollTop, setScrollTop] = React.useState(0)
  const scrollElementRef = React.useRef<HTMLDivElement>(null)

  const handleScroll = React.useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const newScrollTop = e.currentTarget.scrollTop
    setScrollTop(newScrollTop)
    onScroll?.(newScrollTop)
  }, [onScroll])

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
  const endIndex = Math.min(
    items.length - 1,
    Math.floor((scrollTop + containerHeight) / itemHeight) + overscan
  )

  const visibleItems = items.slice(startIndex, endIndex + 1)
  const totalHeight = items.length * itemHeight
  const offsetY = startIndex * itemHeight

  return (
    <div
      ref={scrollElementRef}
      className={cn('overflow-auto', className)}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleItems.map((item, index) => (
            <div
              key={keyExtractor(item, startIndex + index)}
              style={{ height: itemHeight }}
            >
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Image optimization component
interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string
  alt: string
  width?: number
  height?: number
  priority?: boolean
  lazy?: boolean
  blur?: boolean
  quality?: number
  placeholder?: string
  onLoad?: () => void
  onError?: () => void
  fallback?: React.ReactNode
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  priority = false,
  lazy = true,
  blur = true,
  quality = 75,
  placeholder,
  onLoad,
  onError,
  fallback,
  className,
  ...props
}) => {
  const [isLoaded, setIsLoaded] = React.useState(false)
  const [hasError, setHasError] = React.useState(false)
  const [currentSrc, setCurrentSrc] = React.useState<string>('')
  const imgRef = React.useRef<HTMLImageElement>(null)

  // Generate optimized src based on parameters
  React.useEffect(() => {
    const params = new URLSearchParams()
    if (width) params.set('w', width.toString())
    if (height) params.set('h', height.toString())
    if (quality) params.set('q', quality.toString())

    const optimizedSrc = params.toString() 
      ? `${src}?${params.toString()}`
      : src

    setCurrentSrc(optimizedSrc)
  }, [src, width, height, quality])

  const handleLoad = React.useCallback(() => {
    setIsLoaded(true)
    onLoad?.()
  }, [onLoad])

  const handleError = React.useCallback(() => {
    setHasError(true)
    onError?.()
  }, [onError])

  if (hasError && fallback) {
    return <>{fallback}</>
  }

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {/* Placeholder */}
      {!isLoaded && (
        <div
          className={cn(
            'absolute inset-0 bg-muted animate-pulse',
            blur && 'backdrop-blur-sm'
          )}
          style={{ 
            width: width || '100%', 
            height: height || '100%',
            backgroundImage: placeholder ? `url(${placeholder})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* Main image */}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt}
        width={width}
        height={height}
        loading={lazy && !priority ? 'lazy' : 'eager'}
        onLoad={handleLoad}
        onError={handleError}
        className={cn(
          'transition-opacity duration-300',
          isLoaded ? 'opacity-100' : 'opacity-0'
        )}
        {...props}
      />
    </div>
  )
}

// Bundle optimization utilities
export const createLazyComponent = <P extends Record<string, unknown>>(
  importFn: () => Promise<{ default: React.ComponentType<P> }>,
  fallback?: React.ComponentType
) => {
  return React.lazy(importFn)
}

// Performance monitoring hook
export const usePerformanceMonitor = (name: string) => {
  React.useEffect(() => {
    const startTime = performance.now()
    
    return () => {
      const endTime = performance.now()
      const duration = endTime - startTime
      
      // Log performance metrics
      if (process.env.NODE_ENV === 'development') {
        console.log(`⚡ ${name}: ${duration.toFixed(2)}ms`)
      }

      // Send to analytics in production
      if (process.env.NODE_ENV === 'production' && window.gtag) {
        window.gtag('event', 'timing_complete', {
          name: name,
          value: Math.round(duration)
        })
      }
    }
  }, [name])
}

// Memory optimization hook for large datasets
export function useMemoryOptimizedList<T>(
  items: T[],
  maxCacheSize: number = 1000
) {
  const cache = React.useRef(new Map<string, T>())
  const [visibleItems, setVisibleItems] = React.useState<T[]>([])

  const updateVisibleItems = React.useCallback((startIndex: number, endIndex: number) => {
    const visible = items.slice(startIndex, endIndex + 1)
    
    // Update cache
    visible.forEach((item, index) => {
      const key = `${startIndex + index}`
      cache.current.set(key, item)
    })

    // Cleanup cache if it gets too large
    if (cache.current.size > maxCacheSize) {
      const keys = Array.from(cache.current.keys())
      const keysToRemove = keys.slice(0, keys.length - maxCacheSize)
      keysToRemove.forEach(key => cache.current.delete(key))
    }

    setVisibleItems(visible)
  }, [items, maxCacheSize])

  return { visibleItems, updateVisibleItems, cache: cache.current }
}