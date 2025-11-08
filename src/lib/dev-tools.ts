// Enhanced development utilities and debugging tools

// Development mode detection
export const isDevelopment = process.env.NODE_ENV === 'development'

// Enhanced console logging with formatting
export const devLog = {
  info: (message: string, data?: any) => {
    if (isDevelopment) {
      console.log(`🔍 ${message}`, data || '')
    }
  },

  success: (message: string, data?: any) => {
    if (isDevelopment) {
      console.log(`✅ ${message}`, data || '')
    }
  },

  warning: (message: string, data?: any) => {
    if (isDevelopment) {
      console.warn(`⚠️ ${message}`, data || '')
    }
  },

  error: (message: string, error?: any) => {
    if (isDevelopment) {
      console.error(`❌ ${message}`, error || '')
    }
  },

  api: (method: string, url: string, data?: any) => {
    if (isDevelopment) {
      console.log(`🌐 ${method.toUpperCase()} ${url}`, data || '')
    }
  },

  performance: (label: string, startTime: number) => {
    if (isDevelopment) {
      const duration = performance.now() - startTime
      console.log(`⚡ ${label}: ${duration.toFixed(2)}ms`)
    }
  },

  render: (componentName: string, props?: any) => {
    if (isDevelopment) {
      console.log(`🎨 Rendering: ${componentName}`, props || '')
    }
  }
}



// API debugging utilities
export const apiDebugger = {
  logRequest: (url: string, options?: RequestInit) => {
    if (isDevelopment) {
      devLog.api(options?.method || 'GET', url, options?.body)
    }
  },

  logResponse: (url: string, response: Response, data?: any) => {
    if (isDevelopment) {
      const status = response.ok ? '✅' : '❌'
      console.log(`${status} ${response.status} ${url}`, data || '')
    }
  },

  logError: (url: string, error: Error) => {
    if (isDevelopment) {
      devLog.error(`API Error: ${url}`, error)
    }
  },

  // Enhanced fetch wrapper with debugging
  debugFetch: async (url: string, options?: RequestInit) => {
    apiDebugger.logRequest(url, options)
    
    try {
      const response = await fetch(url, options)
      let data: any

      try {
        data = await response.json()
      } catch {
        data = await response.text()
      }

      apiDebugger.logResponse(url, response, data)
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      return { response, data }
    } catch (error) {
      apiDebugger.logError(url, error as Error)
      throw error
    }
  }
}

// State debugging utilities
export const stateDebugger = {
  // Log state changes
  logStateChange: <T>(name: string, oldState: T, newState: T) => {
    if (isDevelopment && oldState !== newState) {
      console.group(`🔄 State Change: ${name}`)
      console.log('Previous:', oldState)
      console.log('Current:', newState)
      console.trace('Change triggered by:')
      console.groupEnd()
    }
  }
}

// Performance monitoring utilities
export const performanceMonitor = {
  // Memory usage monitoring
  logMemoryUsage: (label: string) => {
    if (isDevelopment && 'memory' in performance) {
      const memory = (performance as any).memory
      console.log(`💾 Memory Usage (${label}):`, {
        used: `${Math.round(memory.usedJSHeapSize / 1024 / 1024)}MB`,
        total: `${Math.round(memory.totalJSHeapSize / 1024 / 1024)}MB`,
        limit: `${Math.round(memory.jsHeapSizeLimit / 1024 / 1024)}MB`,
      })
    }
  },

  // Network performance
  measureNetworkRequest: async (url: string, request: () => Promise<any>) => {
    const start = performance.now()
    
    try {
      const result = await request()
      const duration = performance.now() - start
      
      if (isDevelopment) {
        devLog.performance(`Network request: ${url}`, start)
        
        if (duration > 1000) {
          devLog.warning(`Slow network request: ${url} took ${duration.toFixed(2)}ms`)
        }
      }
      
      return result
    } catch (error) {
      const duration = performance.now() - start
      devLog.error(`Network request failed: ${url} (${duration.toFixed(2)}ms)`, error)
      throw error
    }
  },

  // Measure function execution time
  measureExecution: <T>(fn: () => T, label: string): T => {
    const start = performance.now()
    const result = fn()
    const duration = performance.now() - start
    
    if (isDevelopment) {
      devLog.performance(`Execution: ${label}`, start)
      
      if (duration > 16) { // More than 1 frame at 60fps
        devLog.warning(`Slow execution detected: ${label} took ${duration.toFixed(2)}ms`)
      }
    }
    
    return result
  },

  // Measure async function execution time
  measureAsyncExecution: async <T>(fn: () => Promise<T>, label: string): Promise<T> => {
    const start = performance.now()
    
    try {
      const result = await fn()
      const duration = performance.now() - start
      
      if (isDevelopment) {
        devLog.performance(`Async execution: ${label}`, start)
        
        if (duration > 100) {
          devLog.warning(`Slow async execution: ${label} took ${duration.toFixed(2)}ms`)
        }
      }
      
      return result
    } catch (error) {
      const duration = performance.now() - start
      devLog.error(`Async execution failed: ${label} (${duration.toFixed(2)}ms)`, error)
      throw error
    }
  }
}

// Type helpers for better development experience
export type DevMode = typeof isDevelopment

// Testing utilities
export const testUtils = {
  // Mock API responses
  mockApiResponse: <T>(data: T, delay: number = 100): Promise<T> => {
    return new Promise(resolve => {
      setTimeout(() => resolve(data), delay)
    })
  },

  // Generate fake data
  generateFakeUser: () => ({
    id: Math.random().toString(36).substr(2, 9),
    name: `User ${Math.floor(Math.random() * 1000)}`,
    email: `user${Math.floor(Math.random() * 1000)}@example.com`,
    role: ['ADMIN', 'USER', 'MODERATOR'][Math.floor(Math.random() * 3)],
    createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
  }),

  generateFakeStudent: () => ({
    id: Math.random().toString(36).substr(2, 9),
    name: `Student ${Math.floor(Math.random() * 1000)}`,
    nameAr: `طالب ${Math.floor(Math.random() * 1000)}`,
    email: `student${Math.floor(Math.random() * 1000)}@example.com`,
    phone: `+966${Math.floor(Math.random() * 900000000 + 100000000)}`,
    grade: ['KG1', 'KG2', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6'][Math.floor(Math.random() * 8)],
    enrollmentDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
    isActive: Math.random() > 0.1, // 90% active
  }),

  generateFakeCourse: () => ({
    id: Math.random().toString(36).substr(2, 9),
    name: `Course ${Math.floor(Math.random() * 100)}`,
    nameAr: `مقرر ${Math.floor(Math.random() * 100)}`,
    code: `CS${Math.floor(Math.random() * 900 + 100)}`,
    credits: Math.floor(Math.random() * 4 + 1),
    description: 'A comprehensive course covering important topics.',
    instructor: `Instructor ${Math.floor(Math.random() * 50)}`,
    capacity: Math.floor(Math.random() * 30 + 20),
    enrolled: Math.floor(Math.random() * 25 + 5),
  }),

  // Simulate loading states
  simulateLoading: async <T>(fn: () => Promise<T>, minDelay: number = 500): Promise<T> => {
    const start = performance.now()
    const result = await fn()
    const elapsed = performance.now() - start
    
    if (elapsed < minDelay) {
      await new Promise(resolve => setTimeout(resolve, minDelay - elapsed))
    }
    
    return result
  },

  // Generate test data arrays
  generateTestData: <T>(generator: () => T, count: number): T[] => {
    return Array.from({ length: count }, generator)
  },
}

// Environment information utilities
export const envUtils = {
  // Get current environment info
  getEnvInfo: () => ({
    nodeEnv: process.env.NODE_ENV,
    isDevelopment,
    isProduction: process.env.NODE_ENV === 'production',
    isTest: process.env.NODE_ENV === 'test',
    buildTime: process.env.BUILD_TIME || 'unknown',
    version: process.env.NEXT_PUBLIC_APP_VERSION || '0.1.0',
  }),

  // Log environment info
  logEnvInfo: () => {
    if (isDevelopment) {
      console.group('🌍 Environment Info')
      console.table(envUtils.getEnvInfo())
      console.groupEnd()
    }
  },

  // Feature flags for development
  featureFlags: {
    enableAdvancedLogging: process.env.NEXT_PUBLIC_ENABLE_ADVANCED_LOGGING === 'true',
    enablePerformanceMonitoring: process.env.NEXT_PUBLIC_ENABLE_PERF_MONITORING === 'true',
    enableTestData: process.env.NEXT_PUBLIC_ENABLE_TEST_DATA === 'true',
    enableDebugPanels: process.env.NEXT_PUBLIC_ENABLE_DEBUG_PANELS === 'true',
  }
}

// Development shortcuts and helpers
export const devHelpers = {
  // Quick data inspection
  inspect: (data: any, label?: string) => {
    if (isDevelopment) {
      console.group(`🔍 Inspect${label ? `: ${label}` : ''}`)
      console.log('Type:', typeof data)
      console.log('Constructor:', data?.constructor?.name)
      if (Array.isArray(data)) {
        console.log('Length:', data.length)
        console.log('First item:', data[0])
        console.log('Sample:', data.slice(0, 3))
      } else if (data && typeof data === 'object') {
        console.log('Keys:', Object.keys(data))
        console.log('Values:', data)
      } else {
        console.log('Value:', data)
      }
      console.groupEnd()
    }
  },

  // Time a function execution
  time: <T>(fn: () => T, label?: string): T => {
    const timeLabel = label || 'Execution time'
    console.time(timeLabel)
    const result = fn()
    console.timeEnd(timeLabel)
    return result
  },

  // Time an async function execution
  timeAsync: async <T>(fn: () => Promise<T>, label?: string): Promise<T> => {
    const timeLabel = label || 'Async execution time'
    console.time(timeLabel)
    const result = await fn()
    console.timeEnd(timeLabel)
    return result
  },

  // Assert development conditions
  devAssert: (condition: boolean, message: string) => {
    if (isDevelopment && !condition) {
      console.error(`🚨 Development Assertion Failed: ${message}`)
      console.trace()
    }
  },
}

// Initialize development tools
if (isDevelopment) {
  // Log environment info on load
  envUtils.logEnvInfo()
  
  // Add global dev utilities to window for easy access in console
  if (typeof window !== 'undefined') {
    (window as any).devTools = {
      log: devLog,
      api: apiDebugger,
      perf: performanceMonitor,
      test: testUtils,
      env: envUtils,
      helpers: devHelpers,
    }
    
    console.log('🛠️ Development tools available at window.devTools')
  }
}