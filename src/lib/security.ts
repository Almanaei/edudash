import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { NextRequest } from 'next/server'

// Enhanced validation schemas with security checks
export const securePasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must not exceed 128 characters')
  .refine((password) => {
    // Check for common patterns
    const commonPasswords = [
      'password123', '123456789', 'qwerty123', 'admin123', 
      'welcome123', 'password1', '12345678'
    ]
    return !commonPasswords.includes(password.toLowerCase())
  }, 'Password is too common')
  .refine((password) => {
    // Require multiple character types
    const hasUpper = /[A-Z]/.test(password)
    const hasLower = /[a-z]/.test(password)
    const hasNumber = /\d/.test(password)
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password)
    return [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length >= 3
  }, 'Password must contain at least 3 of: uppercase, lowercase, numbers, special characters')
  .refine((password) => {
    // Check for sequential characters
    const hasSequential = /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|123|234|345|456|567|678|789)/i.test(password)
    return !hasSequential
  }, 'Password should not contain sequential characters')

export const emailSchema = z
  .string()
  .email('Invalid email format')
  .max(254, 'Email too long')
  .refine((email) => {
    // Check for valid domain
    const domain = email.split('@')[1]
    return domain && domain.includes('.') && !domain.startsWith('.') && !domain.endsWith('.')
  }, 'Invalid email domain')
  .refine((email) => {
    // Prevent disposable email addresses
    const disposableDomains = [
      '10minutemail.com', 'tempmail.org', 'guerrillamail.com', 
      'mailinator.com', 'throwaway.email'
    ]
    const domain = email.split('@')[1]?.toLowerCase()
    return !disposableDomains.includes(domain)
  }, 'Disposable email addresses are not allowed')

export const userCreateSchema = z.object({
  name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters')
    .regex(/^[a-zA-Z\u0600-\u06FF\s'-]+$/, 'Name contains invalid characters'),
  nameAr: z.string()
    .min(2, 'Arabic name must be at least 2 characters')
    .max(100, 'Arabic name must not exceed 100 characters')
    .regex(/^[\u0600-\u06FF\s'-]+$/, 'Arabic name must contain only Arabic characters')
    .optional(),
  email: emailSchema,
  phone: z.string()
    .regex(/^\+?[\d\s\-\(\)]{10,15}$/, 'Invalid phone number format')
    .optional(),
  password: securePasswordSchema,
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'TEACHER', 'STUDENT', 'PARENT']),
  isActive: z.boolean().default(true),
  notes: z.string().max(1000, 'Notes must not exceed 1000 characters').optional(),
})

// Input sanitization utilities
export const sanitizeInput = {
  // Remove HTML tags and scripts
  cleanHtml: (input: string): string => {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]*>?/gm, '')
      .trim()
  },

  // Sanitize SQL-like input
  escapeSql: (input: string): string => {
    return input
      .replace(/['";\\]/g, '')
      .replace(/(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT|JAVASCRIPT)\b)/gi, '')
      .trim()
  },

  // Sanitize for safe filename usage
  filename: (input: string): string => {
    return input
      .replace(/[^a-zA-Z0-9\-_\u0600-\u06FF]/g, '_')
      .replace(/_{2,}/g, '_')
      .substring(0, 100)
  },

  // Sanitize for URLs
  url: (input: string): string => {
    try {
      const url = new URL(input)
      // Only allow http/https protocols
      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('Invalid protocol')
      }
      return url.toString()
    } catch {
      return ''
    }
  }
}

// Rate limiting utilities
class RateLimiter {
  private requests: Map<string, number[]> = new Map()

  constructor(
    private maxRequests: number = 100,
    private windowMs: number = 60 * 1000 // 1 minute
  ) {}

  isAllowed(identifier: string): boolean {
    const now = Date.now()
    const windowStart = now - this.windowMs

    if (!this.requests.has(identifier)) {
      this.requests.set(identifier, [])
    }

    const userRequests = this.requests.get(identifier)!
    
    // Remove old requests outside the window
    const validRequests = userRequests.filter(time => time > windowStart)
    
    if (validRequests.length >= this.maxRequests) {
      return false
    }

    validRequests.push(now)
    this.requests.set(identifier, validRequests)
    return true
  }

  reset(identifier: string): void {
    this.requests.delete(identifier)
  }

  cleanup(): void {
    const now = Date.now()
    const windowStart = now - this.windowMs

    for (const [identifier, times] of this.requests.entries()) {
      const validTimes = times.filter(time => time > windowStart)
      if (validTimes.length === 0) {
        this.requests.delete(identifier)
      } else {
        this.requests.set(identifier, validTimes)
      }
    }
  }
}

// Create rate limiters for different endpoints
export const rateLimiters = {
  login: new RateLimiter(5, 15 * 60 * 1000), // 5 attempts per 15 minutes
  api: new RateLimiter(100, 60 * 1000), // 100 requests per minute
  upload: new RateLimiter(10, 60 * 1000), // 10 uploads per minute
  export: new RateLimiter(5, 5 * 60 * 1000), // 5 exports per 5 minutes
}

// Security headers middleware
export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': `
    default-src 'self'; 
    script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com; 
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; 
    font-src 'self' https://fonts.gstatic.com; 
    img-src 'self' data: https:; 
    connect-src 'self' https://www.google-analytics.com;
  `.replace(/\s+/g, ' ').trim()
}

// Request validation utilities
export const validateRequest = {
  // Extract and validate client IP
  getClientIP: (request: NextRequest): string => {
    const forwarded = request.headers.get('x-forwarded-for')
    const realIP = request.headers.get('x-real-ip')
    const clientIP = request.headers.get('x-client-ip')
    
    if (forwarded) {
      return forwarded.split(',')[0].trim()
    }
    
    return realIP || clientIP || 'unknown'
  },

  // Validate request origin
  isValidOrigin: (request: NextRequest): boolean => {
    const origin = request.headers.get('origin')
    const host = request.headers.get('host')
    
    if (!origin) return true // Same-origin requests
    
    const allowedOrigins = [
      `https://${host}`,
      `http://${host}`, // For development
      process.env.NEXTAUTH_URL,
    ].filter(Boolean)
    
    return allowedOrigins.includes(origin)
  },

  // Check for suspicious patterns
  isSuspiciousRequest: (request: NextRequest): boolean => {
    const userAgent = request.headers.get('user-agent') || ''
    const referer = request.headers.get('referer') || ''
    
    // Check for bot patterns
    const botPatterns = /bot|crawler|spider|scraper|curl|wget|python|php/i
    if (botPatterns.test(userAgent) && !userAgent.includes('Googlebot')) {
      return true
    }
    
    // Check for SQL injection patterns in URL
    const url = request.url
    const sqlPatterns = /(union|select|insert|delete|update|drop|create|alter|exec|script)/i
    if (sqlPatterns.test(url)) {
      return true
    }
    
    return false
  }
}

// Password utilities
export const passwordUtils = {
  // Generate secure salt
  generateSalt: async (): Promise<string> => {
    return await bcrypt.genSalt(12)
  },

  // Hash password with salt
  hashPassword: async (password: string): Promise<string> => {
    const salt = await passwordUtils.generateSalt()
    return await bcrypt.hash(password, salt)
  },

  // Verify password
  verifyPassword: async (password: string, hash: string): Promise<boolean> => {
    return await bcrypt.compare(password, hash)
  },

  // Generate secure random password
  generateSecurePassword: (length: number = 16): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let result = ''
    
    // Ensure at least one of each required type
    result += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]
    result += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]
    result += '0123456789'[Math.floor(Math.random() * 10)]
    result += '!@#$%^&*'[Math.floor(Math.random() * 8)]
    
    // Fill the rest
    for (let i = result.length; i < length; i++) {
      result += chars[Math.floor(Math.random() * chars.length)]
    }
    
    // Shuffle the result
    return result.split('').sort(() => Math.random() - 0.5).join('')
  }
}

// Audit logging
interface AuditLogEntry {
  userId?: string
  action: string
  resource: string
  resourceId?: string
  ip: string
  userAgent: string
  timestamp: Date
  metadata?: Record<string, any>
}

export const auditLogger = {
  log: async (entry: Omit<AuditLogEntry, 'timestamp'>): Promise<void> => {
    const logEntry: AuditLogEntry = {
      ...entry,
      timestamp: new Date()
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 Audit Log:', logEntry)
    }

    // In production, you would save to database or external service
    // await prisma.auditLog.create({ data: logEntry })
  },

  // Common audit actions
  actions: {
    USER_LOGIN: 'user.login',
    USER_LOGOUT: 'user.logout',
    USER_CREATE: 'user.create',
    USER_UPDATE: 'user.update',
    USER_DELETE: 'user.delete',
    PERMISSION_GRANT: 'permission.grant',
    PERMISSION_REVOKE: 'permission.revoke',
    DATA_EXPORT: 'data.export',
    SETTINGS_UPDATE: 'settings.update',
    PASSWORD_CHANGE: 'password.change',
    SUSPICIOUS_ACTIVITY: 'security.suspicious',
  }
}

// Content Security Policy utilities
export const cspUtils = {
  generateNonce: (): string => {
    return Buffer.from(crypto.randomUUID()).toString('base64')
  },

  buildCSP: (nonce?: string): string => {
    const directives = {
      'default-src': ["'self'"],
      'script-src': [
        "'self'",
        "'unsafe-inline'",
        "'unsafe-eval'",
        nonce ? `'nonce-${nonce}'` : null,
        'https://www.googletagmanager.com',
        'https://www.google-analytics.com'
      ].filter(Boolean),
      'style-src': [
        "'self'",
        "'unsafe-inline'",
        'https://fonts.googleapis.com'
      ],
      'font-src': [
        "'self'",
        'https://fonts.gstatic.com'
      ],
      'img-src': [
        "'self'",
        'data:',
        'https:'
      ],
      'connect-src': [
        "'self'",
        'https://www.google-analytics.com'
      ]
    }

    return Object.entries(directives)
      .map(([key, values]) => `${key} ${values.join(' ')}`)
      .join('; ')
  }
}

export type { AuditLogEntry }