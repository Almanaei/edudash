'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { CalendarIcon, Loader2 } from 'lucide-react'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { Teacher, CreateTeacherData, UpdateTeacherData } from '@/lib/hooks/useTeachers'

const teacherFormSchema = z.object({
  employeeId: z.string().min(1, 'Employee ID is required'),
  name: z.string().min(1, 'English name is required'),
  nameAr: z.string().min(1, 'Arabic name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  specialization: z.string().min(1, 'English specialization is required'),
  specializationAr: z.string().min(1, 'Arabic specialization is required'),
  qualification: z.string().optional(),
  qualificationAr: z.string().optional(),
  experience: z.number().min(0, 'Experience must be non-negative').optional(),
  salary: z.number().min(0, 'Salary must be non-negative').optional(),
  hireDate: z.date().optional(),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  isActive: z.boolean(),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
})

type TeacherFormData = z.infer<typeof teacherFormSchema>

interface TeacherFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  teacher?: Teacher
  onSubmit: (data: CreateTeacherData | UpdateTeacherData) => Promise<void>
  _isLoading?: boolean
}

export default function TeacherFormDialog({
  open,
  onOpenChange,
  teacher,
  onSubmit,
  _isLoading = false,
}: TeacherFormDialogProps) {
  const { t } = useTranslation(['teachers', 'common'])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<TeacherFormData>({
    resolver: zodResolver(teacherFormSchema),
    defaultValues: {
      employeeId: '',
      name: '',
      nameAr: '',
      email: '',
      phone: '',
      specialization: '',
      specializationAr: '',
      qualification: '',
      qualificationAr: '',
      experience: 0,
      salary: 0,
      hireDate: new Date(),
      address: '',
      addressAr: '',
      isActive: true,
      notes: '',
      notesAr: '',
    },
  })

  useEffect(() => {
    if (teacher) {
      form.reset({
        employeeId: teacher.employeeId,
        name: teacher.name,
        nameAr: teacher.nameAr || '',
        email: teacher.email,
        phone: teacher.phone || '',
        specialization: teacher.specialization,
        specializationAr: teacher.specializationAr || '',
        qualification: teacher.qualification || '',
        qualificationAr: teacher.qualificationAr || '',
        experience: teacher.experience || 0,
        salary: teacher.salary || 0,
        hireDate: teacher.hireDate ? new Date(teacher.hireDate) : new Date(),
        address: teacher.address || '',
        addressAr: teacher.addressAr || '',
        isActive: teacher.isActive,
        notes: teacher.notes || '',
        notesAr: teacher.notesAr || '',
      })
    } else {
      form.reset({
        employeeId: '',
        name: '',
        nameAr: '',
        email: '',
        phone: '',
        specialization: '',
        specializationAr: '',
        qualification: '',
        qualificationAr: '',
        experience: 0,
        salary: 0,
        hireDate: new Date(),
        address: '',
        addressAr: '',
        isActive: true,
        notes: '',
        notesAr: '',
      })
    }
  }, [teacher, form])

  const handleSubmit = async (data: TeacherFormData) => {
    setIsSubmitting(true)
    try {
      const submitData = {
        ...data,
        hireDate: data.hireDate?.toISOString(),
        experience: data.experience || undefined,
        salary: data.salary || undefined,
      }
      await onSubmit(submitData)
      onOpenChange(false)
    } catch (error) {
      console.error('Error submitting teacher form:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {teacher ? t('editTeacher') : t('addTeacher')}
          </DialogTitle>
          <DialogDescription>
            {teacher 
              ? t('editTeacherDescription') 
              : t('addTeacherDescription')
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <Tabs defaultValue="personal" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="personal">{t('personalInfo')}</TabsTrigger>
                <TabsTrigger value="professional">{t('professionalInfo')}</TabsTrigger>
                <TabsTrigger value="employment">{t('employmentInfo')}</TabsTrigger>
                <TabsTrigger value="additional">{t('additionalInfo')}</TabsTrigger>
              </TabsList>

              <TabsContent value="personal" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('nameEn')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('nameEnPlaceholder')}
                            {...field}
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
                        <FormLabel>{t('nameAr')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('nameArPlaceholder')}
                            {...field}
                            dir="rtl"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('email')}</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder={t('emailPlaceholder')}
                            {...field}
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
                        <FormLabel>{t('phone')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('phonePlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('addressEn')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('addressEnPlaceholder')}
                            className="resize-none"
                            {...field}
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
                        <FormLabel>{t('addressAr')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('addressArPlaceholder')}
                            className="resize-none"
                            {...field}
                            dir="rtl"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>

              <TabsContent value="professional" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="specialization"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('specializationEn')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('specializationEnPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="specializationAr"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('specializationAr')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('specializationArPlaceholder')}
                            {...field}
                            dir="rtl"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="qualification"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('qualificationEn')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('qualificationEnPlaceholder')}
                            className="resize-none"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="qualificationAr"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('qualificationAr')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('qualificationArPlaceholder')}
                            className="resize-none"
                            {...field}
                            dir="rtl"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="experience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('experience')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder={t('experiencePlaceholder')}
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              <TabsContent value="employment" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="employeeId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('employeeId')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('employeeIdPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="salary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('salary')}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder={t('salaryPlaceholder')}
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="hireDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>{t('hireDate')}</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                'w-full pl-3 text-left font-normal',
                                !field.value && 'text-muted-foreground'
                              )}
                            >
                              {field.value ? (
                                format(field.value, 'PPP')
                              ) : (
                                <span>{t('selectHireDate')}</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date > new Date() || date < new Date('1900-01-01')
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">{t('isActive')}</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          {t('isActiveDescription')}
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </TabsContent>

              <TabsContent value="additional" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('notesEn')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('notesEnPlaceholder')}
                            className="resize-none h-32"
                            {...field}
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
                        <FormLabel>{t('notesAr')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('notesArPlaceholder')}
                            className="resize-none h-32"
                            {...field}
                            dir="rtl"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t('common:cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {teacher ? t('common:update') : t('common:create')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}