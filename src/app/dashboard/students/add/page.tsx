'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StudentFormDialog } from '@/components/students/StudentFormDialog'
import { useStudents, CreateStudentData, UpdateStudentData } from '@/lib/hooks/useStudents'
import { toast } from 'sonner'

export default function AddStudentPage() {
  const { t } = useTranslation(['students', 'common'])
  const router = useRouter()
  const { createStudent, loading } = useStudents()

  const handleSubmit = async (data: CreateStudentData | UpdateStudentData) => {
    try {
      await createStudent(data as CreateStudentData)
      toast.success(t('students:studentCreatedSuccess'))
      router.push('/dashboard/students')
    } catch (error: unknown) {
      console.error('Error creating student:', error)
      
      const errorObj = error as { type?: string; fieldErrors?: Record<string, string | string[]>; message?: string }
      
      if (errorObj.type === 'validation' && errorObj.fieldErrors) {
        // Handle validation errors
        const firstError = Object.values(errorObj.fieldErrors)[0]
        toast.error(Array.isArray(firstError) ? firstError[0] : firstError as string)
      } else {
        toast.error(errorObj.message || t('students:studentCreatedError'))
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
            {t('students:addStudent')}
          </h1>
          <p className="text-muted-foreground mt-2">
            {t('students:addStudentDescription')}
          </p>
        </div>
      </div>

      {/* Add Student Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {t('students:studentInformation')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <StudentFormDialog
            open={true}
            onOpenChange={(open) => {
              if (!open) {
                handleCancel()
              }
            }}
            student={null}
            onSubmit={handleSubmit}
            loading={loading}
            embedded={true}
          />
        </CardContent>
      </Card>
    </div>
  )
}