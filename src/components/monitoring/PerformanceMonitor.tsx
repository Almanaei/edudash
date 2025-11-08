'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { 
  Activity, 
  Zap, 
  Clock, 
  Download, 
  AlertTriangle, 
  CheckCircle, 
  XCircle 
} from 'lucide-react'

interface PerformanceMetrics {
  // Core Web Vitals
  LCP: number // Largest Contentful Paint
  FID: number // First Input Delay  
  CLS: number // Cumulative Layout Shift
  FCP: number // First Contentful Paint
  TTFB: number // Time to First Byte
  
  // Additional metrics
  loadTime: number
  domContentLoaded: number
  memoryUsage: {
    used: number
    total: number
    limit: number
  } | null
}

interface PerformanceMonitorProps {
  showDetails?: boolean
}

export function PerformanceMonitor({ showDetails = false }: PerformanceMonitorProps) {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null)
  const [isSupported, setIsSupported] = useState(false)

  useEffect(() => {
    // Check if Performance Observer is supported
    setIsSupported(
      typeof window !== 'undefined' && 
      'PerformanceObserver' in window &&
      'performance' in window
    )

    if (!isSupported) return

    const collectMetrics = () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      const paint = performance.getEntriesByType('paint')
      
      let memoryUsage = null
      if ('memory' in performance) {
        const memory = (performance as any).memory
        memoryUsage = {
          used: Math.round(memory.usedJSHeapSize / 1048576), // MB
          total: Math.round(memory.totalJSHeapSize / 1048576), // MB
          limit: Math.round(memory.jsHeapSizeLimit / 1048576), // MB
        }
      }

      const fcp = paint.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0
      
      setMetrics({
        LCP: 0, // Will be updated by observer
        FID: 0, // Will be updated by observer
        CLS: 0, // Will be updated by observer
        FCP: fcp,
        TTFB: navigation?.responseStart - navigation?.requestStart || 0,
        loadTime: navigation?.loadEventEnd - navigation?.loadEventStart || 0,
        domContentLoaded: navigation?.domContentLoadedEventEnd - navigation?.domContentLoadedEventStart || 0,
        memoryUsage,
      })
    }

    // Collect initial metrics
    if (document.readyState === 'complete') {
      collectMetrics()
    } else {
      window.addEventListener('load', collectMetrics)
    }

    // Observe LCP
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lastEntry = entries[entries.length - 1] as any
        setMetrics(prev => prev ? { ...prev, LCP: lastEntry.startTime } : null)
      })
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] })

      // Observe FID
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const firstEntry = entries[0] as any
        setMetrics(prev => prev ? { ...prev, FID: firstEntry.processingStart - firstEntry.startTime } : null)
      })
      fidObserver.observe({ entryTypes: ['first-input'] })

      // Observe CLS
      let clsValue = 0
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value
            setMetrics(prev => prev ? { ...prev, CLS: clsValue } : null)
          }
        }
      })
      clsObserver.observe({ entryTypes: ['layout-shift'] })

      return () => {
        lcpObserver.disconnect()
        fidObserver.disconnect()
        clsObserver.disconnect()
        window.removeEventListener('load', collectMetrics)
      }
    } catch (error) {
      console.warn('Performance monitoring not fully supported:', error)
    }
  }, [isSupported])

  if (!isSupported) {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Performance Monitoring Unavailable</AlertTitle>
        <AlertDescription>
          Performance monitoring is not supported in this browser or environment.
        </AlertDescription>
      </Alert>
    )
  }

  if (!metrics) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Performance Monitor
          </CardTitle>
          <CardDescription>Loading performance metrics...</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const _getScoreColor = (value: number, thresholds: { good: number; poor: number }) => {
    if (value <= thresholds.good) return 'bg-green-500'
    if (value <= thresholds.poor) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getScoreIcon = (value: number, thresholds: { good: number; poor: number }) => {
    if (value <= thresholds.good) return <CheckCircle className="h-4 w-4 text-green-500" />
    if (value <= thresholds.poor) return <AlertTriangle className="h-4 w-4 text-yellow-500" />
    return <XCircle className="h-4 w-4 text-red-500" />
  }

  const coreWebVitals = [
    {
      name: 'LCP',
      value: metrics.LCP,
      unit: 'ms',
      description: 'Largest Contentful Paint',
      thresholds: { good: 2500, poor: 4000 },
      icon: <Zap className="h-4 w-4" />,
    },
    {
      name: 'FID', 
      value: metrics.FID,
      unit: 'ms',
      description: 'First Input Delay',
      thresholds: { good: 100, poor: 300 },
      icon: <Clock className="h-4 w-4" />,
    },
    {
      name: 'CLS',
      value: metrics.CLS,
      unit: '',
      description: 'Cumulative Layout Shift',
      thresholds: { good: 0.1, poor: 0.25 },
      icon: <Activity className="h-4 w-4" />,
    },
  ]

  const additionalMetrics = [
    {
      name: 'FCP',
      value: metrics.FCP,
      unit: 'ms',
      description: 'First Contentful Paint',
    },
    {
      name: 'TTFB',
      value: metrics.TTFB,
      unit: 'ms', 
      description: 'Time to First Byte',
    },
    {
      name: 'Load Time',
      value: metrics.loadTime,
      unit: 'ms',
      description: 'Page Load Time',
    },
    {
      name: 'DOM Ready',
      value: metrics.domContentLoaded,
      unit: 'ms',
      description: 'DOM Content Loaded',
    },
  ]

  return (
    <div className="space-y-4">
      {/* Core Web Vitals */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Core Web Vitals
          </CardTitle>
          <CardDescription>
            Key performance metrics that impact user experience
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {coreWebVitals.map((metric) => (
              <div key={metric.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {metric.icon}
                    <span className="font-medium">{metric.name}</span>
                    {getScoreIcon(metric.value, metric.thresholds)}
                  </div>
                  <Badge variant="outline">
                    {metric.value.toFixed(metric.name === 'CLS' ? 3 : 0)}{metric.unit}
                  </Badge>
                </div>
                <Progress 
                  value={Math.min((metric.value / metric.thresholds.poor) * 100, 100)}
                  className="h-2"
                />
                <p className="text-xs text-muted-foreground">{metric.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Memory Usage */}
      {metrics.memoryUsage && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Memory Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Used: {metrics.memoryUsage.used} MB</span>
                <span>Total: {metrics.memoryUsage.total} MB</span>
                <span>Limit: {metrics.memoryUsage.limit} MB</span>
              </div>
              <Progress 
                value={(metrics.memoryUsage.used / metrics.memoryUsage.limit) * 100}
                className="h-2"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Additional Metrics */}
      {showDetails && (
        <Card>
          <CardHeader>
            <CardTitle>Additional Metrics</CardTitle>
            <CardDescription>
              Detailed performance measurements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {additionalMetrics.map((metric) => (
                <div key={metric.name} className="text-center">
                  <div className="text-2xl font-bold">
                    {metric.value.toFixed(0)}{metric.unit}
                  </div>
                  <div className="text-sm text-muted-foreground">{metric.name}</div>
                  <div className="text-xs text-muted-foreground">{metric.description}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}