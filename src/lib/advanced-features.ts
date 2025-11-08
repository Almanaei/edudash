'use client'

import * as React from 'react'
// Socket.io client with proper typing
let io: any = null

if (typeof window !== 'undefined') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const socketLib = require('socket.io-client')
    io = socketLib.io || socketLib.default || socketLib
  } catch (e) {
    console.warn('Socket.IO client not available:', e)
  }
}

// Global type declarations
declare global {
  interface Window {
    gtag: (
      command: 'event' | 'config' | 'js',
      targetId: string,
      config?: Record<string, any>
    ) => void
  }
}

// Real-time notification system
interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  timestamp: Date
  userId?: string
  read: boolean
  actions?: Array<{
    label: string
    action: () => void
  }>
}

export interface NotificationContextType {
  notifications: Notification[]
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void
  removeNotification: (id: string) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  clearAll: () => void
  unreadCount: number
}

const NotificationContext = React.createContext<NotificationContextType | null>(null)

// Notification management utilities
export const notificationUtils = {
  createNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>): Notification => ({
    ...notification,
    id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date(),
    read: false,
  }),

  connectWebSocket: (url: string, onNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void) => {
    if (typeof window === 'undefined') return null
    
    const socket = io(url || '', { autoConnect: true })
    
    socket.on('notification', onNotification)
    socket.on('connect', () => {
      console.log('Connected to real-time notifications')
    })
    
    return socket
  },

  shouldAutoRemove: (notification: Notification) => notification.type !== 'error',
  
  getAutoRemoveDelay: () => 10000, // 10 seconds
}

// Hook for notification management (to be used in React components)
export const createNotificationHook = () => {
  return {
    useNotifications: () => {
      const context = React.useContext(NotificationContext)
      if (!context) {
        throw new Error('useNotifications must be used within NotificationProvider')
      }
      return context
    }
  }
}

// Advanced analytics hook
interface AnalyticsEvent {
  event: string
  category?: string
  label?: string
  value?: number
  userId?: string
  metadata?: Record<string, any>
}

export const useAnalytics = () => {
  const track = React.useCallback((event: AnalyticsEvent) => {
    // Google Analytics
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', event.event, {
        event_category: event.category,
        event_label: event.label,
        value: event.value,
        user_id: event.userId,
        custom_parameter_1: JSON.stringify(event.metadata),
      })
    }

    // Custom analytics endpoint
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...event,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
      }),
    }).catch(console.error)
  }, [])

  const trackPageView = React.useCallback((page: string) => {
    track({
      event: 'page_view',
      category: 'Navigation',
      label: page,
    })
  }, [track])

  const trackUserAction = React.useCallback((action: string, details?: Record<string, any>) => {
    track({
      event: 'user_action',
      category: 'Interaction',
      label: action,
      metadata: details,
    })
  }, [track])

  const trackError = React.useCallback((error: Error, context?: string) => {
    track({
      event: 'error',
      category: 'Error',
      label: error.message,
      metadata: {
        stack: error.stack,
        context,
      },
    })
  }, [track])

  return {
    track,
    trackPageView,
    trackUserAction,
    trackError,
  }
}

// Data export/import utilities
export const dataExportUtils = {
  // Export to CSV
  exportToCSV: <T extends Record<string, any>>(
    data: T[],
    filename: string,
    headers?: Record<keyof T, string>
  ) => {
    if (data.length === 0) return

    const keys = Object.keys(data[0]) as (keyof T)[]
    const headerRow = headers 
      ? keys.map(key => headers[key] || String(key)).join(',')
      : keys.join(',')

    const csvContent = [
      headerRow,
      ...data.map(row => 
        keys.map(key => {
          const value = row[key]
          // Escape commas and quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`
          }
          return String(value || '')
        }).join(',')
      )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${filename}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  },

  // Export to Excel
  exportToExcel: async <T extends Record<string, any>>(
    data: T[],
    filename: string,
    _sheetName: string = 'Sheet1'
  ) => {
    // This would require a library like xlsx
    // For now, we'll export as CSV
    dataExportUtils.exportToCSV(data, filename)
  },

  // Import from CSV
  importFromCSV: (file: File): Promise<Record<string, string>[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string
          const lines = text.split('\n').filter(line => line.trim())
          
          if (lines.length < 2) {
            reject(new Error('CSV file must have at least header and one data row'))
            return
          }

          const headers = lines[0].split(',').map(header => header.trim().replace(/"/g, ''))
          const rows = lines.slice(1).map(line => {
            const values = line.split(',').map(value => value.trim().replace(/"/g, ''))
            const row: Record<string, string> = {}
            headers.forEach((header, index) => {
              row[header] = values[index] || ''
            })
            return row
          })

          resolve(rows)
        } catch (error) {
          reject(error)
        }
      }

      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  },

  // Validate import data
  validateImportData: <T>(
    data: Record<string, string>[],
    schema: (row: Record<string, string>) => T,
    maxRows: number = 1000
  ): { valid: T[]; errors: Array<{ row: number; errors: string[] }> } => {
    if (data.length > maxRows) {
      throw new Error(`Import limited to ${maxRows} rows. File contains ${data.length} rows.`)
    }

    const valid: T[] = []
    const errors: Array<{ row: number; errors: string[] }> = []

    data.forEach((row, index) => {
      try {
        const validatedRow = schema(row)
        valid.push(validatedRow)
      } catch (error) {
        errors.push({
          row: index + 1,
          errors: error instanceof Error ? [error.message] : ['Validation failed']
        })
      }
    })

    return { valid, errors }
  }
}

// Workflow automation hooks
interface WorkflowStep {
  id: string
  name: string
  type: 'condition' | 'action' | 'delay'
  config: Record<string, any>
  nextStep?: string
  condition?: (data: any) => boolean
}

interface Workflow {
  id: string
  name: string
  trigger: string
  steps: WorkflowStep[]
  isActive: boolean
}

export const useWorkflow = () => {
  const [workflows] = React.useState<Workflow[]>([])
  const [isRunning, setIsRunning] = React.useState<Set<string>>(new Set())

  const executeWorkflow = React.useCallback(async (
    workflowId: string,
    triggerData: any
  ) => {
    const workflow = workflows.find(w => w.id === workflowId)
    if (!workflow || !workflow.isActive) return

    setIsRunning(prev => new Set([...prev, workflowId]))

    try {
      let currentStepId: string | undefined = workflow.steps[0]?.id
      const data = triggerData

      while (currentStepId) {
        const step = workflow.steps.find(s => s.id === currentStepId)
        if (!step) break

        switch (step.type) {
          case 'condition':
            if (step.condition && !step.condition(data)) {
              // Condition failed, workflow stops
              return
            }
            break

          case 'action':
            // Execute action based on step config
            await executeWorkflowAction(step, data)
            break

          case 'delay':
            // Wait for specified time
            await new Promise(resolve => 
              setTimeout(resolve, step.config.duration || 1000)
            )
            break
        }

        currentStepId = step.nextStep
      }
    } finally {
      setIsRunning(prev => {
        const newSet = new Set(prev)
        newSet.delete(workflowId)
        return newSet
      })
    }
  }, [workflows])

  const executeWorkflowAction = async (step: WorkflowStep, _data: any) => {
    // This would be expanded based on your specific actions
    switch (step.config.action) {
      case 'send_notification':
        // Send notification
        break
      case 'update_status':
        // Update record status
        break
      case 'send_email':
        // Send email
        break
      default:
        console.warn(`Unknown workflow action: ${step.config.action}`)
    }
  }

  return {
    workflows,
    executeWorkflow,
    isRunning: (workflowId: string) => isRunning.has(workflowId),
  }
}

// Advanced caching hook
interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

export const useAdvancedCache = <T>(
  key: string,
  fetcher: () => Promise<T>,
  options: {
    ttl?: number // Time to live in milliseconds
    staleWhileRevalidate?: number // Time to serve stale data while revalidating
    maxAge?: number // Maximum age before forced refresh
  } = {}
) => {
  const {
    ttl = 5 * 60 * 1000, // 5 minutes
    staleWhileRevalidate = 60 * 1000, // 1 minute
    maxAge = 30 * 60 * 1000, // 30 minutes
  } = options

  const [cache, setCache] = React.useState<Map<string, CacheEntry<T>>>(new Map())
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<Error | null>(null)

  const getCachedData = React.useCallback(() => {
    const entry = cache.get(key)
    if (!entry) return null

    const now = Date.now()
    const age = now - entry.timestamp

    // Data is fresh
    if (age < ttl) {
      return { data: entry.data, isStale: false }
    }

    // Data is stale but within staleWhileRevalidate window
    if (age < ttl + staleWhileRevalidate) {
      return { data: entry.data, isStale: true }
    }

    // Data is too old
    if (age > maxAge) {
      cache.delete(key)
      return null
    }

    return { data: entry.data, isStale: true }
  }, [cache, key, ttl, staleWhileRevalidate, maxAge])

  const fetchData = React.useCallback(async (forceRefresh = false) => {
    const cached = getCachedData()
    
    if (cached && !forceRefresh && !cached.isStale) {
      return cached.data
    }

    setIsLoading(true)
    setError(null)

    try {
      const data = await fetcher()
      
      setCache(prev => new Map(prev).set(key, {
        data,
        timestamp: Date.now(),
        ttl,
      }))

      return data
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Fetch failed')
      setError(error)
      
      // Return cached data if available, even if stale
      if (cached) {
        return cached.data
      }
      
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [getCachedData, fetcher, key, ttl])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  const cached = getCachedData()

  return {
    data: cached?.data,
    isLoading,
    error,
    isStale: cached?.isStale ?? false,
    refresh: () => fetchData(true),
    invalidate: () => {
      setCache(prev => {
        const newCache = new Map(prev)
        newCache.delete(key)
        return newCache
      })
    },
  }
}

export type { Notification, AnalyticsEvent, Workflow, WorkflowStep }