'use client'

import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useTranslation } from 'react-i18next'
import { CreateCourseData, UpdateCourseData } from '@/lib/hooks/useCourses'

const courseFormSchema = z.object({
  name: z.string().min(1),
  nameAr: z.string().min(1),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),
  courseCode: z.string().min(1),
  duration: z.number().min(1),
  fee: z.number().min(0),
  maxStudents: z.number().min(1),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isActive: z.boolean().optional(),
  teacherId: z.string().optional(),
})

type CourseFormData = z.infer<typeof courseFormSchema>

type CourseFormProps = {
  defaultValues?: Partial<CourseFormData>
  onSubmit: (data: CreateCourseData | UpdateCourseData) => Promise<void>
  teachers?: Array<{ id: string; name: string; email?: string }>
  isLoading?: boolean
}

export default function CourseForm({ defaultValues = {}, onSubmit, teachers = [], isLoading = false }: CourseFormProps) {
  const { t } = useTranslation(['courses', 'common'])

  const form = useForm({
    resolver: zodResolver(courseFormSchema),
    defaultValues: {
      name: '',
      nameAr: '',
      description: '',
      descriptionAr: '',
      courseCode: '',
      duration: 30,
      fee: 0,
      maxStudents: 30,
      level: 'BEGINNER',
      startDate: undefined,
      endDate: undefined,
      isActive: true,
      teacherId: undefined,
      ...defaultValues,
    }
  })

  const handleSubmit = async (data: CourseFormData) => {
    // Radix Select requires non-empty string values. If sentinel selected, convert to undefined.
    if (data.teacherId === '__none') {
      data.teacherId = undefined
    }
    await onSubmit(data as CreateCourseData | UpdateCourseData)
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} data-testid="course-form" className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem>
              <FormLabel>{t('nameEn')}</FormLabel>
              <FormControl>
                <Input data-testid="course-name" placeholder={t('nameEnPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="nameAr" render={({ field }) => (
            <FormItem>
              <FormLabel>{t('nameAr')}</FormLabel>
              <FormControl>
                <Input data-testid="course-name-ar" placeholder={t('nameArPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        <FormField control={form.control} name="courseCode" render={({ field }) => (
          <FormItem>
            <FormLabel>{t('courseCode')}</FormLabel>
            <FormControl>
              <Input data-testid="course-code" placeholder={t('courseCodePlaceholder')} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <div className="grid grid-cols-3 gap-4">
          <FormField control={form.control} name="duration" render={({ field }) => (
            <FormItem>
              <FormLabel>{t('duration')}</FormLabel>
              <FormControl>
                <Input data-testid="course-duration" type="number" {...field} onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="fee" render={({ field }) => (
            <FormItem>
              <FormLabel>{t('fee')}</FormLabel>
              <FormControl>
                <Input data-testid="course-fee" type="number" step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="maxStudents" render={({ field }) => (
            <FormItem>
              <FormLabel>{t('maxStudents')}</FormLabel>
              <FormControl>
                <Input data-testid="course-max" type="number" {...field} onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="level" render={({ field }) => (
            <FormItem>
              <FormLabel>{t('level')}</FormLabel>
              <FormControl>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger>
                    <SelectValue data-testid="course-level" placeholder={t('selectLevel')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEGINNER">{t('beginner')}</SelectItem>
                    <SelectItem value="INTERMEDIATE">{t('intermediate')}</SelectItem>
                    <SelectItem value="ADVANCED">{t('advanced')}</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="teacherId" render={({ field }) => (
            <FormItem>
              <FormLabel>{t('teacher')}</FormLabel>
              <FormControl>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger>
                    <SelectValue data-testid="course-teacher" placeholder={t('selectTeacher')} />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Use a non-empty sentinel value and map it to undefined on submit */}
                    <SelectItem value="__none">{t('noTeacher')}</SelectItem>
                    {teachers.map(tchr => (
                      <SelectItem key={tchr.id} value={tchr.id}>{tchr.name} ({tchr.email})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-muted-foreground">{t('isActiveDescription')}</div>
          </div>
          <FormField control={form.control} name="isActive" render={({ field }) => (
            <FormItem>
              <FormControl>
                <Switch checked={!!field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )} />
        </div>

        <div className="flex justify-end">
          <Button type="submit" data-testid="submit-course-button" disabled={isLoading}>{isLoading ? 'Saving...' : t('common:save')}</Button>
        </div>
      </form>
    </Form>
  )
}
