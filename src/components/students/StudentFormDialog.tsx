'use client'

import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, Upload, Save, X } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

import { CreateStudentData, UpdateStudentData, Student } from '@/lib/hooks/useStudents'

// Validation schema
const studentSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  name: z.string().min(1, 'Name is required'),
  nameAr: z.string().optional(),
  email: z.string().email('Invalid email format'),
  phone: z.string().optional(),
  dateOfBirth: z.date().optional(),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  nationality: z.string().optional(),
  nationalityAr: z.string().optional(),
  guardianName: z.string().optional(),
  guardianPhone: z.string().optional(),
  guardianEmail: z.string().email('Invalid email format').optional().or(z.literal('')),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  feesStatus: z.enum(['PAID', 'PENDING', 'OVERDUE', 'PARTIAL']).optional(),
  enrollmentDate: z.date().optional(),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
  avatar: z.any().optional(),
})

type StudentFormData = z.infer<typeof studentSchema>

interface StudentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  student?: Student | null
  onSubmit: (data: CreateStudentData | UpdateStudentData) => Promise<void>
  loading?: boolean
  embedded?: boolean // Add this prop for embedded mode
}

export function StudentFormDialog({
  open,
  onOpenChange,
  student,
  onSubmit,
  loading = false,
  embedded = false, // Add this prop
}: StudentFormDialogProps) {
  const { t } = useTranslation(['students', 'common'])

  const [_submitting, setSubmitting] = useState(false)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  const form = useForm<StudentFormData>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      studentId: '',
      name: '',
      nameAr: '',
      email: '',
      phone: '',
      address: '',
      addressAr: '',
      nationality: '',
      nationalityAr: '',
      guardianName: '',
  guardianPhone: '',
  guardianEmail: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
      feesStatus: 'PENDING',
      notes: '',
      notesAr: '',
    },
  })

  // Reset form when student changes
  useEffect(() => {
    if (student) {
      form.reset({
        studentId: student.studentId,
        name: student.name,
        nameAr: student.nameAr || '',
        email: student.email,
        phone: student.phone || '',
        dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth) : undefined,
        address: student.address || '',
        addressAr: student.addressAr || '',
        nationality: student.nationality || '',
        nationalityAr: student.nationalityAr || '',
        guardianName: student.guardianName || '',
  guardianPhone: student.guardianPhone || '',
  guardianEmail: student.guardianEmail || '',
  emergencyContactName: (student as any).emergencyContactName || '',
  emergencyContactPhone: (student as any).emergencyContactPhone || '',
        feesStatus: student.feesStatus,
        enrollmentDate: student.enrollmentDate ? new Date(student.enrollmentDate) : undefined,
        notes: student.notes || '',
        notesAr: student.notesAr || '',
        avatar: undefined,
      })
      setAvatarPreview(student.avatar || null)
    } else {
      form.reset({
        studentId: '',
        name: '',
        nameAr: '',
        email: '',
        phone: '',
        address: '',
        addressAr: '',
        nationality: '',
        nationalityAr: '',
        guardianName: '',
  guardianPhone: '',
  guardianEmail: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
        feesStatus: 'PENDING',
        notes: '',
        notesAr: '',
        avatar: undefined,
      })
      setAvatarPreview(null)
      setAvatarFile(null)
    }
  }, [student, form])

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setAvatarFile(file)
      const reader = new FileReader()
      reader.onload = (ev) => {
        setAvatarPreview(ev.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (data: StudentFormData) => {
    try {
      setSubmitting(true)

      // NOTE: avatarFile should be uploaded to storage/server to get a URL.
      // For now we include the preview data URL as avatar (placeholder behavior).
      const submitData = {
        ...data,
        dateOfBirth: data.dateOfBirth?.toISOString(),
        enrollmentDate: data.enrollmentDate?.toISOString(),
        avatar: avatarPreview || undefined,
      }

      await onSubmit(submitData)
      // success: close and reset
      onOpenChange(false)
      form.reset()
      setAvatarFile(null)
      setAvatarPreview(null)
    } catch (_error) {
      console.error('Error submitting form:', _error)
      // If the error is a structured validation error thrown from the API client
      if ((_error as any)?.type === 'validation') {
        const ve = _error as any
        // If there's a fieldErrors map, set errors on corresponding fields
        if (ve.fieldErrors && typeof ve.fieldErrors === 'object') {
          for (const [field, message] of Object.entries(ve.fieldErrors)) {
            // react-hook-form expects the field name as used in the form schema
            try {
              form.setError(field as any, { type: 'server', message: message as string })
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            } catch (_e) {
              // If setting error for unknown field, log and continue
              console.warn('Unknown field error from server:', field, message)
            }
          }
        }

        // If server provided detailed Zod issues, map their path->message
        if (ve.details && Array.isArray(ve.details)) {
          ve.details.forEach((issue: any) => {
            const path = Array.isArray(issue.path) ? issue.path.join('.') : String(issue.path)
            const msg = issue.message || 'Invalid value'
            try {
              form.setError(path as any, { type: 'server', message: msg })
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            } catch (_e) {
              console.warn('Unknown zod issue field from server:', path, msg)
            }
          })
        }
        // keep the dialog open so the user can correct errors
        return
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDialogOpenChange = (val: boolean) => {
    if (!val) {
      form.reset()
      setAvatarFile(null)
      setAvatarPreview(null)
    }
    onOpenChange(val)
  }

  // Form content component for reuse
  const FormContent = () => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {/* Avatar Upload Section */}
        <div className="flex flex-col items-center space-y-4">
          <div className="relative">
            <Avatar className="h-24 w-24">
              <AvatarImage src={avatarPreview || student?.avatar || ''} />
              <AvatarFallback className="text-lg">
                {student?.name?.charAt(0) || 'N'}
              </AvatarFallback>
            </Avatar>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full p-0"
              onClick={() => avatarInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
            </Button>
          </div>
          {avatarFile && (
            <p className="text-sm text-muted-foreground">
              {t('students:form.avatarSelected')}: {avatarFile.name}
            </p>
          )}
        </div>

        {/* Personal Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="studentId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('students:studentId')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('students:studentIdPlaceholder')}
                    {...field}
                    data-testid="student-id-input"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('students:name')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('students:namePlaceholder')}
                    {...field}
                    data-testid="student-name-input"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="nameAr"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('students:nameAr')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('students:nameArPlaceholder')}
                    {...field}
                    dir="rtl"
                    data-testid="student-name-ar-input"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('students:email')}</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder={t('students:emailPlaceholder')}
                    {...field}
                    data-testid="student-email-input"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('students:phone')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('students:phonePlaceholder')}
                    {...field}
                    data-testid="student-phone-input"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dateOfBirth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('students:dateOfBirth')}</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    value={field.value ? field.value.toISOString().split('T')[0] : ''}
                    onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                    data-testid="student-dob-input"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Address Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">{t('students:addressInformation')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:address')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('students:addressPlaceholder')}
                      {...field}
                      data-testid="student-address-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="addressAr"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:addressAr')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('students:addressArPlaceholder')}
                      dir="rtl"
                      {...field}
                      data-testid="student-address-ar-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nationality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:nationality')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('students:nationalityPlaceholder')}
                      {...field}
                      data-testid="student-nationality-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nationalityAr"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:nationalityAr')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('students:nationalityArPlaceholder')}
                      {...field}
                      dir="rtl"
                      data-testid="student-nationality-ar-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Guardian Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">{t('students:guardianInformation')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="guardianName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:guardianName')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('students:guardianNamePlaceholder')}
                      {...field}
                      data-testid="guardian-name-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="guardianPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:guardianPhone')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('students:guardianPhonePlaceholder')}
                      {...field}
                      data-testid="guardian-phone-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="guardianEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:guardianEmail')}</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder={t('students:guardianEmailPlaceholder')}
                      {...field}
                      data-testid="guardian-email-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="feesStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:feesStatus')}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="fees-status-select">
                        <SelectValue placeholder={t('students:selectFeesStatus')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="PAID">{t('students:paid')}</SelectItem>
                      <SelectItem value="PENDING">{t('students:pending')}</SelectItem>
                      <SelectItem value="OVERDUE">{t('students:overdue')}</SelectItem>
                      <SelectItem value="PARTIAL">{t('students:partial')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">{t('students:additionalInformation')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:notes')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('students:notesPlaceholder')}
                      {...field}
                      data-testid="student-notes-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notesAr"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('students:notesAr')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('students:notesArPlaceholder')}
                      dir="rtl"
                      {...field}
                      data-testid="student-notes-ar-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            <X className="mr-2 h-4 w-4" />
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto"
            data-testid="submit-student-form"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('common:saving')}
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                {student ? t('common:update') : t('common:create')}
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  )

  // If embedded mode, render form directly without dialog wrapper
  if (embedded) {
    return <FormContent />
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white border border-border shadow-lg rounded-lg">
        <DialogHeader>
          <DialogTitle>
            {student ? t('students:editStudent') : t('students:addStudent')}
          </DialogTitle>
          <DialogDescription>
            {student 
              ? t('students:editStudentDescription') 
              : t('students:addStudentDescription')
            }
          </DialogDescription>
        </DialogHeader>

        <FormContent />
      </DialogContent>
    </Dialog>
  )
}