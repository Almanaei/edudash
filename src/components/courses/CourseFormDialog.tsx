'use client'

import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import CourseForm from './CourseForm'
import { Course, CreateCourseData, UpdateCourseData } from '@/lib/hooks/useCourses'
import { Button } from '@/components/ui/button'

interface CourseFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  course?: Course
  onSubmit: (data: CreateCourseData | UpdateCourseData) => Promise<void>
  teachers?: Array<{
    id: string
    name: string
    nameAr?: string
    email: string
  }>
  isLoading?: boolean
}

export default function CourseFormDialog({
  open,
  onOpenChange,
  course,
  onSubmit,
  teachers = [],
  isLoading = false,
}: CourseFormDialogProps) {
  const { t } = useTranslation(['courses', 'common'])
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setIsSubmitting(Boolean(isLoading))
  }, [isLoading])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{course ? t('editCourse') : t('addCourse')}</DialogTitle>
          <DialogDescription>
            {course ? t('editCourseDescription') : t('addCourseDescription')}
          </DialogDescription>
        </DialogHeader>

        <CourseForm
          defaultValues={
            course
              ? {
                  name: course.name,
                  nameAr: course.nameAr,
                  description: course.description || '',
                  descriptionAr: course.descriptionAr || '',
                  courseCode: course.courseCode,
                  duration: course.duration,
                  fee: course.fee,
                  maxStudents: course.maxStudents,
                  level: course.level,
                  startDate: course.startDate,
                  endDate: course.endDate,
                  isActive: course.isActive,
                  teacherId: course.teacher?.id || undefined,
                }
              : undefined
          }
          teachers={teachers}
          onSubmit={async (data) => {
            setIsSubmitting(true)
            try {
              await onSubmit(data as CreateCourseData | UpdateCourseData)
              onOpenChange(false)
            } finally {
              setIsSubmitting(false)
            }
          }}
          isLoading={isSubmitting}
        />

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t('common:cancel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}