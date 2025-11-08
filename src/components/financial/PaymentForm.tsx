'use client'

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AlertCircle, CheckCircle } from 'lucide-react'

interface Student {
  id: string
  name: string
  email: string
  enrollments: {
    course: {
      id: string
      name: string
      nameAr: string
      fee: number
    }
  }[]
}

interface PaymentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'cash' },
  { value: 'BANK_TRANSFER', label: 'bank_transfer' },
  { value: 'CREDIT_CARD', label: 'credit_card' },
  { value: 'CHEQUE', label: 'cheque' },
  { value: 'ONLINE', label: 'online' },
]

export function PaymentForm({ open, onOpenChange, onSuccess }: PaymentFormProps) {
  const { t } = useTranslation('financial')
  const [students, setStudents] = useState<Student[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  
  const [formData, setFormData] = useState({
    studentId: '',
    amount: '',
    method: '',
    description: '',
    courseId: '',
  })

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)

  // Load students when dialog opens
  useEffect(() => {
    if (open) {
      fetchStudents()
      setFormData({
        studentId: '',
        amount: '',
        method: '',
        description: '',
        courseId: '',
      })
      setSelectedStudent(null)
      setError(null)
      setSuccess(false)
    }
  }, [open])

  const fetchStudents = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/students/for-payments?include=enrollments')
      if (response.ok) {
        const studentsData = await response.json()
        setStudents(studentsData)
      } else {
        setError('Failed to load students')
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      setError('Failed to load students')
    } finally {
      setIsLoading(false)
    }
  }

  const handleStudentChange = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    setSelectedStudent(student || null)
    setFormData(prev => ({ 
      ...prev, 
      studentId,
      courseId: '', // Reset course selection
      amount: '', // Reset amount
    }))
  }

  const handleCourseChange = (courseId: string) => {
    setFormData(prev => ({ ...prev, courseId }))
    
    // Auto-fill amount with course fee if a course is selected
    if (selectedStudent && courseId) {
      const enrollment = selectedStudent.enrollments.find(e => e.course.id === courseId)
      if (enrollment) {
        setFormData(prev => ({ 
          ...prev, 
          amount: enrollment.course.fee.toString(),
          description: `Payment for ${enrollment.course.name}`
        }))
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.studentId || !formData.amount || !formData.method) {
      setError('Please fill in all required fields')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: formData.studentId,
          amount: parseFloat(formData.amount),
          method: formData.method,
          description: formData.description || undefined,
          courseId: formData.courseId || undefined,
        }),
      })

      if (response.ok) {
        setSuccess(true)
        setTimeout(() => {
          onSuccess()
          onOpenChange(false)
        }, 1500)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Failed to create payment')
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      setError('Failed to create payment')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center justify-center py-8">
            <CheckCircle className="h-12 w-12 text-green-600 mb-4" />
            <h3 className="text-lg font-semibold mb-2">{t('paymentCreated')}</h3>
            <p className="text-sm text-muted-foreground text-center">
              {t('paymentCreatedSuccess')}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('addPayment')}</DialogTitle>
          <DialogDescription>
            {t('addPaymentDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Student Selection */}
          <div className="space-y-2">
            <Label htmlFor="student">{t('student')} *</Label>
            <Select 
              value={formData.studentId} 
              onValueChange={handleStudentChange}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('selectStudent')} />
              </SelectTrigger>
              <SelectContent>
                {students.map(student => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.name} ({student.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Course Selection (optional) */}
          {selectedStudent && selectedStudent.enrollments.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="course">{t('course')} ({t('optional')})</Label>
              <Select 
                value={formData.courseId} 
                onValueChange={handleCourseChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('selectCourse')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t('noCourseSelected')}</SelectItem>
                  {selectedStudent.enrollments.map(enrollment => (
                    <SelectItem key={enrollment.course.id} value={enrollment.course.id}>
                      {enrollment.course.name} - ${enrollment.course.fee}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">{t('amount')} *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              required
            />
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label htmlFor="method">{t('paymentMethod')} *</Label>
            <Select 
              value={formData.method} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, method: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('selectMethod')} />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map(method => (
                  <SelectItem key={method.value} value={method.value}>
                    {t(method.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">{t('description')} ({t('optional')})</Label>
            <Textarea
              id="description"
              placeholder={t('paymentDescription')}
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <span className="text-sm text-red-600">{error}</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting ? t('creating') : t('createPayment')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// Add these translation keys to the financial.json files
export const paymentFormTranslations = {
  en: {
    paymentCreated: "Payment Created!",
    paymentCreatedSuccess: "The payment has been successfully created and is now pending.",
    addPaymentDescription: "Create a new payment record for a student.",
    selectStudent: "Select a student",
    selectCourse: "Select a course (optional)",
    selectMethod: "Select payment method",
    noCourseSelected: "No specific course",
    optional: "optional",
    paymentDescription: "Enter payment description...",
    cancel: "Cancel",
    creating: "Creating...",
    createPayment: "Create Payment",
  },
  ar: {
    paymentCreated: "تم إنشاء الدفعة!",
    paymentCreatedSuccess: "تم إنشاء الدفعة بنجاح وهي الآن في انتظار المعالجة.",
    addPaymentDescription: "إنشاء سجل دفع جديد لطالب.",
    selectStudent: "اختر طالب",
    selectCourse: "اختر دورة (اختياري)",
    selectMethod: "اختر طريقة الدفع",
    noCourseSelected: "لا توجد دورة محددة",
    optional: "اختياري",
    paymentDescription: "أدخل وصف الدفعة...",
    cancel: "إلغاء",
    creating: "جاري الإنشاء...",
    createPayment: "إنشاء دفعة",
  }
}