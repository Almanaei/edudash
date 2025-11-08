'use client'

import * as React from 'react'
import { AlertCircle, RefreshCw, Home, Bug, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'

interface ErrorInfo {
  componentStack: string
  errorBoundary?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  errorId: string
  retryCount: number
}

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ComponentType<ErrorFallbackProps>
  onError?: (error: Error, errorInfo: ErrorInfo, errorId: string) => void
  enableRetry?: boolean
  maxRetries?: number
  resetOnPropsChange?: boolean
  resetKeys?: Array<string | number>
  isolate?: boolean
  level?: 'page' | 'section' | 'component'
}

interface ErrorFallbackProps {
  error: Error
  errorInfo: ErrorInfo
  resetError: () => void
  retry: () => void
  canRetry: boolean
  errorId: string
  level: 'page' | 'section' | 'component'
  retryCount: number
  maxRetries: number
}

// Enhanced Error Boundary Class
class EnhancedErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private resetTimeoutId: number | null = null

  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      retryCount: 0,
    }
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    return {
      hasError: true,
      error,
      errorId,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { onError } = this.props
    const { errorId } = this.state

    // Log error details
    console.error(`Error Boundary [${errorId}]:`, error)
    console.error('Component stack:', errorInfo.componentStack)

    this.setState({ errorInfo })

    // Report error to external service
    if (onError) {
      onError(error, errorInfo, errorId)
    } else {
      this.reportError(error, errorInfo, errorId)
    }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    const { resetOnPropsChange, resetKeys } = this.props
    const { hasError } = this.state

    if (hasError && resetOnPropsChange && resetKeys) {
      const hasResetKeyChanged = resetKeys.some(
        (key, index) => prevProps.resetKeys?.[index] !== key
      )
      
      if (hasResetKeyChanged) {
        this.resetError()
      }
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      window.clearTimeout(this.resetTimeoutId)
    }
  }

  reportError = (error: Error, errorInfo: ErrorInfo, errorId: string) => {
    // Report to analytics/monitoring service
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'exception', {
        description: error.message,
        fatal: false,
        error_id: errorId,
      })
    }

    // You can integrate with services like Sentry, LogRocket, etc.
    if (process.env.NODE_ENV === 'production') {
      // Example: Sentry.captureException(error, { extra: { errorInfo, errorId } })
    }
  }

  resetError = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      retryCount: 0,
    })
  }

  retry = () => {
    const { maxRetries = 3 } = this.props
    const { retryCount } = this.state

    if (retryCount < maxRetries) {
      this.setState(prevState => ({
        hasError: false,
        error: null,
        errorInfo: null,
        errorId: '',
        retryCount: prevState.retryCount + 1,
      }))
    }
  }

  render() {
    const { children, fallback: FallbackComponent, level = 'component', maxRetries = 3 } = this.props
    const { hasError, error, errorInfo, errorId, retryCount } = this.state

    if (hasError && error && errorInfo) {
      const canRetry = retryCount < maxRetries
      const fallbackProps: ErrorFallbackProps = {
        error,
        errorInfo,
        resetError: this.resetError,
        retry: this.retry,
        canRetry,
        errorId,
        level,
        retryCount,
        maxRetries,
      }

      if (FallbackComponent) {
        return <FallbackComponent {...fallbackProps} />
      }

      return <DefaultErrorFallback {...fallbackProps} />
    }

    return children
  }
}

// Default Error Fallback Component
const DefaultErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  errorInfo,
  resetError,
  retry,
  canRetry,
  errorId,
  level,
  retryCount,
  maxRetries,
}) => {
  const [showDetails, setShowDetails] = React.useState(false)
  const [copied, setCopied] = React.useState(false)

  const getErrorSeverity = () => {
    if (level === 'page') return 'high'
    if (level === 'section') return 'medium'
    return 'low'
  }

  const getErrorTitle = () => {
    switch (level) {
      case 'page':
        return 'Page Error'
      case 'section':
        return 'Section Error'
      default:
        return 'Component Error'
    }
  }

  const getErrorDescription = () => {
    switch (level) {
      case 'page':
        return 'An error occurred while loading this page. Please try refreshing or return to the home page.'
      case 'section':
        return 'An error occurred in this section. You can try refreshing this section or continue using other parts of the application.'
      default:
        return 'A component failed to load properly. This should not affect the rest of the application.'
    }
  }

  const copyErrorDetails = async () => {
    const errorDetails = `
Error ID: ${errorId}
Error: ${error.message}
Stack: ${error.stack}
Component Stack: ${errorInfo.componentStack}
Timestamp: ${new Date().toISOString()}
URL: ${window.location.href}
User Agent: ${navigator.userAgent}
    `.trim()

    try {
      await navigator.clipboard.writeText(errorDetails)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy error details:', err)
    }
  }

  const severity = getErrorSeverity()

  return (
    <div className={cn(
      'flex items-center justify-center p-6',
      level === 'page' && 'min-h-[50vh]',
      level === 'section' && 'min-h-[20vh]',
    )}>
      <Card className={cn(
        'w-full max-w-2xl',
        severity === 'high' && 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/10',
        severity === 'medium' && 'border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/10',
        severity === 'low' && 'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950/10',
      )}>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={cn(
              'flex items-center justify-center rounded-full p-2',
              severity === 'high' && 'bg-red-100 text-red-600 dark:bg-red-900/50',
              severity === 'medium' && 'bg-orange-100 text-orange-600 dark:bg-orange-900/50',
              severity === 'low' && 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/50',
            )}>
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2">
                {getErrorTitle()}
                <Badge variant={severity === 'high' ? 'destructive' : 'secondary'}>
                  {severity} severity
                </Badge>
              </CardTitle>
              <CardDescription className="mt-1">
                {getErrorDescription()}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Error Message */}
          <div className="rounded-md bg-muted p-3">
            <p className="text-sm font-mono text-muted-foreground">
              {error.message}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {canRetry && (
              <Button onClick={retry} variant="default" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry ({maxRetries - retryCount} attempts left)
              </Button>
            )}
            
            <Button onClick={resetError} variant="outline" size="sm">
              Reset Component
            </Button>

            {level === 'page' && (
              <Button 
                onClick={() => window.location.href = '/dashboard'} 
                variant="outline" 
                size="sm"
              >
                <Home className="h-4 w-4 mr-2" />
                Go Home
              </Button>
            )}

            <Button onClick={() => window.location.reload()} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Page
            </Button>
          </div>

          {/* Technical Details */}
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowDetails(!showDetails)}
                className="w-full justify-between"
              >
                <span className="flex items-center gap-2">
                  <Bug className="h-4 w-4" />
                  Technical Details
                </span>
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3 space-y-3">
              <div className="text-xs text-muted-foreground">
                <strong>Error ID:</strong> {errorId}
              </div>
              
              <div className="rounded-md bg-muted p-3">
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap overflow-auto max-h-32">
                  {error.stack}
                </pre>
              </div>

              <div className="rounded-md bg-muted p-3">
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap overflow-auto max-h-32">
                  {errorInfo.componentStack}
                </pre>
              </div>

              <Button onClick={copyErrorDetails} variant="outline" size="sm" className="w-full">
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy Error Details
                  </>
                )}
              </Button>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  )
}

// Hook for error handling in functional components
export const useErrorHandler = () => {
  const [error, setError] = React.useState<Error | null>(null)

  const resetError = React.useCallback(() => {
    setError(null)
  }, [])

  const handleError = React.useCallback((error: Error) => {
    setError(error)
  }, [])

  React.useEffect(() => {
    if (error) {
      throw error
    }
  }, [error])

  return { handleError, resetError, hasError: !!error }
}

// Async error boundary hook
export const useAsyncError = () => {
  const { handleError } = useErrorHandler()

  return React.useCallback((error: Error) => {
    handleError(error)
  }, [handleError])
}

// HOC for error boundary
export const withErrorBoundary = <P extends Record<string, unknown>>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) => {
  const WrappedComponent = (props: P) => (
    <EnhancedErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </EnhancedErrorBoundary>
  )

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`
  
  return WrappedComponent
}

export { EnhancedErrorBoundary as ErrorBoundary }
export type { ErrorBoundaryProps, ErrorFallbackProps }