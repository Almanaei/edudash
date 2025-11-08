'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Calendar as CalendarIcon, Loader2, Save } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useTeachers, CreateTeacherData } from '@/lib/hooks/useTeachers'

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

export default function AddTeacherPage() {
  const { t } = useTranslation(['teachers', 'common'])
  const router = useRouter()
  const { createTeacher, isLoading } = useTeachers()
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

  const handleSubmit = async (data: TeacherFormData) => {
    try {
      setIsSubmitting(true)
      
      const teacherData: CreateTeacherData = {
        ...data,
        phone: data.phone || undefined,
        qualification: data.qualification || undefined,
        qualificationAr: data.qualificationAr || undefined,
        experience: data.experience || undefined,
        salary: data.salary || undefined,
        hireDate: data.hireDate ? data.hireDate.toISOString() : undefined,
        address: data.address || undefined,
        addressAr: data.addressAr || undefined,
        notes: data.notes || undefined,
        notesAr: data.notesAr || undefined,
      }

      await createTeacher(teacherData)
      toast.success(t('teacherCreatedSuccess'))
      router.push('/dashboard/teachers')
    } catch (error) {
      console.error('Error creating teacher:', error)
      toast.error(t('teacherCreatedError'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBack = () => {
    router.push('/dashboard/teachers')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handleBack}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common:back')}
        </Button>
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            {t('addTeacher')}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t('addTeacherDescription')}
          </p>
        </div>
      </div>

      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>{t('teacherInformation')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <Tabs defaultValue="personal" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="personal">{t('personalInfo')}</TabsTrigger>
                  <TabsTrigger value="professional">{t('professionalInfo')}</TabsTrigger>
                  <TabsTrigger value="employment">{t('employmentInfo')}</TabsTrigger>
                  <TabsTrigger value="additional">{t('additionalInfo')}</TabsTrigger>
                </TabsList>

                {/* Personal Information Tab */}
                <TabsContent value="personal" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="employeeId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('employeeId')}</FormLabel>
                          <FormControl>
                            <Input placeholder={t('employeeIdPlaceholder')} {...field} />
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
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('nameEn')}</FormLabel>
                          <FormControl>
                            <Input placeholder={t('nameEnPlaceholder')} {...field} />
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
                            <Input placeholder={t('nameArPlaceholder')} {...field} />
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
                            <Input placeholder={t('phonePlaceholder')} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hireDate"
                      render={({ field }) => (
                        <FormItem>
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
                  </div>
                </TabsContent>

                {/* Professional Information Tab */}
                <TabsContent value="professional" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="specialization"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('specializationEn')}</FormLabel>
                          <FormControl>
                            <Input placeholder={t('specializationEnPlaceholder')} {...field} />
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
                            <Input placeholder={t('specializationArPlaceholder')} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="qualification"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('qualificationEn')}</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder={t('qualificationEnPlaceholder')}
                              {...field}
                              rows={3}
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
                              {...field}
                              rows={3}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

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
                              onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                {/* Employment Information Tab */}
                <TabsContent value="employment" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="salary"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('salary')}</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder={t('salaryPlaceholder')}
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                          <div className="space-y-0.5">
                            <FormLabel>{t('isActive')}</FormLabel>
                            <div className="text-sm text-gray-500">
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
                  </div>
                </TabsContent>

                {/* Additional Information Tab */}
                <TabsContent value="additional" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('addressEn')}</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder={t('addressEnPlaceholder')}
                              {...field}
                              rows={3}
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
                              {...field}
                              rows={3}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('notesEn')}</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder={t('notesEnPlaceholder')}
                              {...field}
                              rows={3}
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
                              {...field}
                              rows={3}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              {/* Form Actions */}
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBack}
                  className="sm:order-1"
                >
                  {t('common:cancel')}
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || isLoading}
                  className="sm:order-2 sm:ml-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t('common:creating')}
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {t('addTeacher')}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}