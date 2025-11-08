import { useState, useCallback, useRef, useEffect, useMemo } from 'react'

/**
 * Custom hook for debouncing values
 * Useful for search inputs and API calls
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

/**
 * Custom hook for throttling function calls
 * Useful for scroll handlers and resize events
 */
export function useThrottle<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const lastRan = useRef<number>(Date.now())

  return useCallback(
    ((...args) => {
      if (Date.now() - lastRan.current >= delay) {
        callback(...args)
        lastRan.current = Date.now()
      }
    }) as T,
    [callback, delay]
  )
}

/**
 * Custom hook for intersection observer
 * Useful for lazy loading and infinite scroll
 */
export function useIntersectionObserver(
  callback: (entries: IntersectionObserverEntry[]) => void,
  options?: IntersectionObserverInit
) {
  const targetRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const target = targetRef.current
    if (!target) return

    const observer = new IntersectionObserver(callback, options)
    observer.observe(target)

    return () => {
      observer.unobserve(target)
      observer.disconnect()
    }
  }, [callback, options])

  return targetRef
}

/**
 * Custom hook for virtual scrolling
 * Optimizes large lists by rendering only visible items
 */
export function useVirtualScroll<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 5,
}: {
  items: T[]
  itemHeight: number
  containerHeight: number
  overscan?: number
}) {
  const [scrollTop, setScrollTop] = useState(0)

  const visibleItems = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
    const endIndex = Math.min(
      items.length,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    )

    return {
      startIndex,
      endIndex,
      items: items.slice(startIndex, endIndex),
      totalHeight: items.length * itemHeight,
      offsetY: startIndex * itemHeight,
    }
  }, [items, itemHeight, containerHeight, scrollTop, overscan])

  const handleScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    setScrollTop(e.currentTarget.scrollTop)
  }, [])

  return {
    ...visibleItems,
    handleScroll,
  }
}

/**
 * Custom hook for memoizing expensive calculations
 * with dependency tracking
 */
export function useExpensiveCalculation<T>(
  calculation: () => T,
  dependencies: React.DependencyList
): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => calculation(), [calculation, ...dependencies])
}

/**
 * Custom hook for lazy loading images
 */
export function useLazyImage(src: string, placeholder?: string) {
  const [imageSrc, setImageSrc] = useState(placeholder || '')
  const [isLoaded, setIsLoaded] = useState(false)
  const [isError, setIsError] = useState(false)

  const targetRef = useIntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !isLoaded && !isError) {
          const img = new Image()
          img.onload = () => {
            setImageSrc(src)
            setIsLoaded(true)
          }
          img.onerror = () => {
            setIsError(true)
          }
          img.src = src
        }
      })
    },
    { threshold: 0.1 }
  )

  return {
    imageSrc,
    isLoaded,
    isError,
    targetRef,
  }
}

/**
 * Performance monitoring utilities
 */
export const performanceUtils = {
  /**
   * Measure the time taken for a function to execute
   */
  measureTime: async <T>(name: string, fn: () => Promise<T> | T): Promise<T> => {
    const start = performance.now()
    const result = await fn()
    const end = performance.now()
    
    console.log(`${name} took ${end - start} milliseconds`)
    
    // In production, you might want to send this to an analytics service
    if (typeof window !== 'undefined' && 'gtag' in window) {
      ;(window as any).gtag('event', 'timing_complete', {
        name: name,
        value: Math.round(end - start),
      })
    }
    
    return result
  },

  /**
   * Mark performance milestones
   */
  mark: (name: string) => {
    if (typeof performance !== 'undefined' && performance.mark) {
      performance.mark(name)
    }
  },

  /**
   * Measure between two performance marks
   */
  measure: (name: string, startMark: string, endMark: string) => {
    if (typeof performance !== 'undefined' && performance.measure) {
      performance.measure(name, startMark, endMark)
    }
  },

  /**
   * Get Core Web Vitals
   */
  getCoreWebVitals: () => {
    if (typeof window === 'undefined') return

    // This would typically use the web-vitals library
    // For now, we'll provide a basic implementation
    return {
      LCP: 0, // Largest Contentful Paint
      FID: 0, // First Input Delay
      CLS: 0, // Cumulative Layout Shift
    }
  },
}

/**
 * Memory optimization utilities
 */
export const memoryUtils = {
  /**
   * Clear unnecessary data from memory
   */
  cleanup: (refs: React.RefObject<any>[]) => {
    refs.forEach(ref => {
      if (ref.current) {
        ref.current = null
      }
    })
  },

  /**
   * Monitor memory usage (development only)
   */
  monitorMemory: () => {
    if (process.env.NODE_ENV === 'development' && 'memory' in performance) {
      const memory = (performance as any).memory
      console.log('Memory usage:', {
        used: Math.round(memory.usedJSHeapSize / 1048576) + ' MB',
        total: Math.round(memory.totalJSHeapSize / 1048576) + ' MB',
        limit: Math.round(memory.jsHeapSizeLimit / 1048576) + ' MB',
      })
    }
  },
}