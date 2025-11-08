'use client'

import { useState } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { GraduationCap, Loader2, Globe, CheckCircle, XCircle, Eye, EyeOff, Mail, Lock } from 'lucide-react'
import { useI18n } from '@/lib/hooks/useI18n'
import { ClientOnly } from '@/components/common/client-only'

export default function SignInPage() {
  const { t } = useTranslation(['auth', 'common'])
  const { language, changeLanguage } = useI18n()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Real-time email validation
  const validateEmail = (email: string) => {
    if (!email) {
      setEmailError('')
      return false
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setEmailError(language === 'ar' ? 'تنسيق البريد الإلكتروني غير صحيح' : 'Invalid email format')
      return false
    }
    
    setEmailError('')
    return true
  }

  // Real-time password validation
  const validatePassword = (password: string) => {
    if (!password) {
      setPasswordError('')
      return false
    }
    
    if (password.length < 6) {
      setPasswordError(language === 'ar' ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters')
      return false
    }
    
    setPasswordError('')
    return true
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setEmail(value)
    if (value) {
      validateEmail(value)
    } else {
      setEmailError('')
    }
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setPassword(value)
    if (value) {
      validatePassword(value)
    } else {
      setPasswordError('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Final validation before submit
    const isEmailValid = validateEmail(email)
    const isPasswordValid = validatePassword(password)
    
    if (!isEmailValid || !isPasswordValid) {
      toast.error(t('auth:loginAttemptFailed'), {
        description: language === 'ar' ? 'يرجى تصحيح الأخطاء أولاً' : 'Please fix the errors first',
        icon: <XCircle className="h-4 w-4" />
      })
      return
    }
    
    setIsLoading(true)
    setError('')

    // Show loading toast
    const loadingToast = toast.loading(t('auth:loggingIn'), {
      description: t('auth:pleaseWait')
    })

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      // Dismiss loading toast
      toast.dismiss(loadingToast)

      if (result?.error) {
        // Determine error message based on the error type
        let errorMessage = t('auth:loginFailed')
        
        if (result.error === 'User not found') {
          errorMessage = t('auth:userNotFound')
        } else if (result.error === 'Invalid password') {
          errorMessage = t('auth:invalidPassword')
        } else if (result.error === 'Invalid credentials') {
          errorMessage = t('auth:invalidCredentials')
        }

        setError(errorMessage)
        toast.error(t('auth:loginAttemptFailed'), {
          description: errorMessage,
          icon: <XCircle className="h-4 w-4" />
        })
        
        // Focus back to email field for retry
        setTimeout(() => {
          document.getElementById('email')?.focus()
        }, 100)
      } else {
        // Success! Show success message
        toast.success(t('auth:loginSuccess'), {
          description: t('auth:redirecting'),
          icon: <CheckCircle className="h-4 w-4" />
        })

        setIsRedirecting(true)
        
        // Get updated session and redirect
        const session = await getSession()
        if (session) {
          // Small delay to show the success message
          setTimeout(() => {
            router.push('/dashboard')
          }, 1000)
        }
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      // Dismiss loading toast
      toast.dismiss(loadingToast)
      
      const errorMessage = t('auth:loginError')
      setError(errorMessage)
      toast.error(t('auth:loginAttemptFailed'), {
        description: errorMessage,
        icon: <XCircle className="h-4 w-4" />
      })
      
      // Focus back to email field for retry
      setTimeout(() => {
        document.getElementById('email')?.focus()
      }, 100)
    } finally {
      if (!isRedirecting) {
        setIsLoading(false)
      }
    }
  }

  const toggleLanguage = () => {
    changeLanguage(language === 'en' ? 'ar' : 'en')
  }

  const handleQuickAdminLogin = async () => {
    // Fill in admin credentials
    setEmail('admin@edudash.com')
    setPassword('admin123')
    
    // Clear any existing errors
    setEmailError('')
    setPasswordError('')
    setError('')
    
    setIsLoading(true)

    // Show quick login toast
    const loadingToast = toast.loading(
      language === 'ar' ? 'تسجيل دخول سريع...' : 'Quick login in progress...', 
      {
        description: language === 'ar' ? 'جاري تسجيل الدخول كمدير' : 'Logging in as admin'
      }
    )

    try {
      const result = await signIn('credentials', {
        email: 'admin@edudash.com',
        password: 'admin123',
        redirect: false,
      })

      // Dismiss loading toast
      toast.dismiss(loadingToast)

      if (result?.error) {
        let errorMessage = t('auth:loginFailed')
        
        if (result.error === 'User not found') {
          errorMessage = t('auth:userNotFound')
        } else if (result.error === 'Invalid password') {
          errorMessage = t('auth:invalidPassword')
        } else if (result.error === 'Invalid credentials') {
          errorMessage = t('auth:invalidCredentials')
        }

        setError(errorMessage)
        toast.error(t('auth:loginAttemptFailed'), {
          description: errorMessage,
          icon: <XCircle className="h-4 w-4" />
        })
      } else {
        // Success! Show success message
        toast.success(
          language === 'ar' ? 'تم تسجيل الدخول بنجاح!' : 'Admin login successful!', 
          {
            description: t('auth:redirecting'),
            icon: <CheckCircle className="h-4 w-4" />
          }
        )

        setIsRedirecting(true)
        
        // Get updated session and redirect
        const session = await getSession()
        if (session) {
          // Small delay to show the success message
          setTimeout(() => {
            router.push('/dashboard')
          }, 800)
        }
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars  
    } catch (_error) {
      // Dismiss loading toast
      toast.dismiss(loadingToast)
      
      const errorMessage = t('auth:loginError')
      setError(errorMessage)
      toast.error(t('auth:loginAttemptFailed'), {
        description: errorMessage,
        icon: <XCircle className="h-4 w-4" />
      })
    } finally {
      if (!isRedirecting) {
        setIsLoading(false)
      }
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${language === 'ar' ? 'rtl' : 'ltr'}`} dir={language === 'ar' ? 'rtl' : 'ltr'}>
      
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="p-3 border rounded">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold">
              {t('common:appName')}
            </h1>
          </div>
          <p className="text-sm">
            <ClientOnly fallback="Educational Institute Management System">
              {language === 'ar' 
                ? 'نظام إدارة المؤسسات التعليمية المتقدم' 
                : 'Advanced Educational Institute Management'
              }
            </ClientOnly>
          </p>
        </div>

        {/* Language Toggle */}
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            disabled={isLoading || isRedirecting}
          >
            <Globe className="h-4 w-4 mr-2" />
            <ClientOnly fallback="English">
              {language === 'en' ? 'العربية' : 'English'}
            </ClientOnly>
          </Button>
        </div>

        {/* Success Redirect Overlay */}
        {isRedirecting && (
          <div className="fixed inset-0 bg-white/90 flex items-center justify-center z-50">
            <Card className="w-full max-w-sm mx-4 bg-white shadow-lg">
              <CardContent className="p-6">
                <div className="flex flex-col items-center space-y-4 text-center">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div>
                    <h3 className="font-bold text-gray-900">{t('auth:loginSuccess')}</h3>
                    <p className="text-sm text-gray-600">{t('auth:redirecting')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    <span className="text-sm text-gray-600">
                      <ClientOnly fallback="Please wait...">
                        {language === 'ar' ? 'يرجى الانتظار...' : 'Please wait...'}
                      </ClientOnly>
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Sign In Form */}
        <Card role="main" aria-labelledby="signin-title">
          <CardHeader>
            <CardTitle id="signin-title" className="text-xl text-center">
              {t('auth:signIn')}
            </CardTitle>
            <CardDescription className="text-center">
              <ClientOnly fallback="Enter your credentials to access the dashboard">
                {language === 'ar' 
                  ? 'أدخل بياناتك للوصول إلى لوحة التحكم'
                  : 'Enter your credentials to access the dashboard'
                }
              </ClientOnly>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate role="form" aria-label={t('auth:signIn')}>
              {error && (
                <Alert variant="destructive" role="alert" aria-live="polite">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div>
                <Label htmlFor="email">{t('common:email')}</Label>
                <div className="relative">
                  <div className={`absolute top-1/2 transform -translate-y-1/2 ${language === 'ar' ? 'right-3' : 'left-3'}`}>
                    <Mail className="h-4 w-4" />
                  </div>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder={language === 'ar' ? 'أدخل بريدك الإلكتروني' : 'Enter your email'}
                    value={email}
                    onChange={handleEmailChange}
                    required
                    disabled={isLoading || isRedirecting}
                    data-testid="email-input"
                    aria-invalid={!!emailError}
                    aria-describedby={emailError ? 'email-error' : undefined}
                    className={`${language === 'ar' ? 'pr-10 pl-3' : 'pl-10 pr-3'} ${
                      emailError ? 'border-red-500' : email && !emailError ? 'border-green-500' : ''
                    }`}
                  />
                  {email && (
                    <div className={`absolute top-1/2 transform -translate-y-1/2 ${language === 'ar' ? 'left-3' : 'right-3'}`}>
                      {emailError ? (
                        <XCircle className="h-4 w-4 text-red-500" />
                      ) : (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      )}
                    </div>
                  )}
                </div>
                {emailError && (
                  <p id="email-error" className="text-sm text-red-600 mt-1" role="alert" aria-live="polite">
                    {emailError}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="password">{t('common:password')}</Label>
                <div className="relative">
                  <div className={`absolute top-1/2 transform -translate-y-1/2 ${language === 'ar' ? 'right-3' : 'left-3'}`}>
                    <Lock className="h-4 w-4" />
                  </div>
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder={language === 'ar' ? 'أدخل كلمة المرور' : 'Enter your password'}
                    value={password}
                    onChange={handlePasswordChange}
                    required
                    disabled={isLoading || isRedirecting}
                    data-testid="password-input"
                    aria-invalid={!!passwordError}
                    aria-describedby={passwordError ? 'password-error' : 'password-toggle-desc'}
                    className={`${language === 'ar' ? 'pr-10 pl-10' : 'pl-10 pr-10'} ${
                      passwordError ? 'border-red-500' : password && !passwordError ? 'border-green-500' : ''
                    }`}
                  />
                  <button
                    type="button"
                    data-testid="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute top-1/2 transform -translate-y-1/2 ${language === 'ar' ? 'left-3' : 'right-3'}`}
                    disabled={isLoading || isRedirecting}
                    aria-label={showPassword ? 
                      (language === 'ar' ? 'إخفاء كلمة المرور' : 'Hide password') : 
                      (language === 'ar' ? 'إظهار كلمة المرور' : 'Show password')
                    }
                    aria-describedby="password-toggle-desc"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <span id="password-toggle-desc" className="sr-only">
                    {language === 'ar' ? 'انقر لإظهار أو إخفاء كلمة المرور' : 'Click to show or hide password'}
                  </span>
                </div>
                {passwordError && (
                  <p id="password-error" className="text-sm text-red-600 mt-1" role="alert" aria-live="polite">
                    {passwordError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || isRedirecting || !email || !password || !!emailError || !!passwordError}
                data-testid="login-button"
              >
                {(isLoading || isRedirecting) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isRedirecting ? t('auth:redirecting') : (isLoading ? t('auth:loggingIn') : t('auth:signIn'))}
              </Button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-4 p-3 bg-gray-50 rounded border">
              <p className="text-sm font-medium mb-2">
                <ClientOnly fallback="Demo Credentials">
                  {language === 'ar' ? 'بيانات تجريبية' : 'Demo Credentials'}
                </ClientOnly>
              </p>
              <div className="text-xs space-y-1">
                <p>Email: admin@edudash.com</p>
                <p>Password: admin123</p>
              </div>
            </div>

            {/* Quick Admin Login for Development */}
            {process.env.NODE_ENV === 'development' && (
              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border-blue-200 text-blue-700 shadow-sm"
                  onClick={handleQuickAdminLogin}
                  disabled={isLoading || isRedirecting}
                  data-testid="quick-admin-login"
                >
                  <GraduationCap className="mr-2 h-4 w-4" />
                  <ClientOnly fallback="Quick Admin Login">
                    {language === 'ar' ? 'تسجيل دخول سريع للمدير' : 'Quick Admin Login'}
                  </ClientOnly>
                  <span className="ml-2 text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded-full font-medium">
                    DEV
                  </span>
                </Button>
                <p className="text-xs text-gray-500 mt-1 text-center">
                  <ClientOnly fallback="Development only - Auto-fills admin credentials">
                    {language === 'ar' 
                      ? 'للتطوير فقط - يملأ بيانات المدير تلقائياً' 
                      : 'Development only - Auto-fills admin credentials'
                    }
                  </ClientOnly>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}