"use client"

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import CourseForm from '@/components/courses/CourseForm'
import { useCourses, CreateCourseData, UpdateCourseData } from '@/lib/hooks/useCourses'
import { toast } from 'sonner'

interface Teacher {
  id: string
  name: string
  nameAr?: string
  email: string
}

export default function AddCoursePage() {
  const { t } = useTranslation(['courses', 'common'])
  const router = useRouter()
  const { createCourse, isLoading } = useCourses()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [teachersLoading, setTeachersLoading] = useState(true)

  // Fetch teachers on component mount
  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        setTeachersLoading(true)
        const response = await fetch('/api/teachers')
        if (response.ok) {
          const data = await response.json()
          setTeachers(data.teachers || [])
        } else {
          console.error('Failed to fetch teachers')
        }
      } catch (error) {
        console.error('Error fetching teachers:', error)
      } finally {
        setTeachersLoading(false)
      }
    }

    fetchTeachers()
  }, [])

  const handleSubmit = async (data: CreateCourseData | UpdateCourseData) => {
    try {
      await createCourse(data as CreateCourseData)
      toast.success(t('courses:courseCreatedSuccess'))
      router.push('/dashboard/courses')
    } catch (error: unknown) {
      console.error('Error creating course:', error)
      
      const errorObj = error as { type?: string; fieldErrors?: Record<string, string | string[]>; message?: string }
      
      if (errorObj.type === 'validation' && errorObj.fieldErrors) {
        // Handle validation errors
        const firstError = Object.values(errorObj.fieldErrors)[0]
        toast.error(Array.isArray(firstError) ? firstError[0] : firstError as string)
      } else {
        toast.error(errorObj.message || t('courses:courseCreatedError'))
      }
    }
  }

  const handleCancel = () => {
    router.back()
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCancel}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('common:back')}
          </Button>
        </div>
        
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('courses:addCourse')}
          </h1>
          <p className="text-muted-foreground mt-2">
            {t('courses:addCourseDescription')}
          </p>
        </div>
      </div>

      {/* Add Course Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {t('courses:basicInformation')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CourseForm
            onSubmit={handleSubmit}
            teachers={teachers}
            isLoading={isLoading || teachersLoading}
          />
        </CardContent>
      </Card>
    </div>
  )
}
