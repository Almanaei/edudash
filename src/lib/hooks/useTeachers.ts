import { useState, useCallback } from 'react'
import { toast } from 'sonner'

export interface Teacher {
  id: string
  employeeId: string
  name: string
  nameAr?: string
  email: string
  phone?: string
  avatar?: string
  specialization: string
  specializationAr?: string
  qualification?: string
  qualificationAr?: string
  experience?: number
  salary?: number
  hireDate: string
  address?: string
  addressAr?: string
  isActive: boolean
  notes?: string
  notesAr?: string
  createdAt: string
  updatedAt: string
  courses?: Array<{
    id: string
    name: string
    nameAr: string
    courseCode: string
    isActive: boolean
    _count?: {
      enrollments: number
    }
  }>
  _count?: {
    courses: number
  }
}

export interface TeacherFilters {
  search?: string
  status?: string
  specialization?: string
}

export interface CreateTeacherData {
  employeeId: string
  name: string
  nameAr: string
  email: string
  phone?: string
  avatar?: string
  specialization: string
  specializationAr: string
  qualification?: string
  qualificationAr?: string
  experience?: number
  salary?: number
  hireDate?: string
  address?: string
  addressAr?: string
  isActive?: boolean
  notes?: string
  notesAr?: string
}

export interface UpdateTeacherData extends Partial<CreateTeacherData> {
  id?: string
}

export interface BulkActionData {
  action: 'activate' | 'deactivate' | 'delete' | 'export'
  teacherIds: string[]
}

export function useTeachers() {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  })

  const fetchTeachers = useCallback(async (
    page: number = 1,
    limit: number = 10,
    filters: TeacherFilters = {}
  ) => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...Object.fromEntries(
          Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined)
        ),
      })

      const response = await fetch(`/api/teachers?${params}`)
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch teachers')
      }

      const data = await response.json()
      setTeachers(data.teachers)
      setPagination(data.pagination)
    } catch (error) {
      console.error('Error fetching teachers:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to fetch teachers')
      setTeachers([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getTeacher = useCallback(async (id: string): Promise<Teacher | null> => {
    try {
      const response = await fetch(`/api/teachers/${id}`)
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch teacher')
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching teacher:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to fetch teacher')
      return null
    }
  }, [])

  const createTeacher = useCallback(async (teacherData: CreateTeacherData) => {
    try {
      const response = await fetch('/api/teachers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(teacherData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create teacher')
      }

      const newTeacher = await response.json()
      setTeachers(prev => [newTeacher, ...prev])
      toast.success('Teacher created successfully')
      return newTeacher
    } catch (error) {
      console.error('Error creating teacher:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create teacher')
      throw error
    }
  }, [])

  const updateTeacher = useCallback(async (id: string, teacherData: UpdateTeacherData) => {
    try {
      const response = await fetch(`/api/teachers/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(teacherData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update teacher')
      }

      const updatedTeacher = await response.json()
      setTeachers(prev => 
        prev.map(teacher => 
          teacher.id === id ? updatedTeacher : teacher
        )
      )
      toast.success('Teacher updated successfully')
      return updatedTeacher
    } catch (error) {
      console.error('Error updating teacher:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update teacher')
      throw error
    }
  }, [])

  const deleteTeacher = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/teachers/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete teacher')
      }

      setTeachers(prev => prev.filter(teacher => teacher.id !== id))
      toast.success('Teacher deleted successfully')
    } catch (error) {
      console.error('Error deleting teacher:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete teacher')
      throw error
    }
  }, [])

  const bulkAction = useCallback(async (data: BulkActionData) => {
    try {
      const response = await fetch('/api/teachers/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to perform bulk action')
      }

      const result = await response.json()
      
      if (data.action === 'export') {
        return result.data
      }

      // Refresh teachers after successful bulk action
      await fetchTeachers(pagination.page, pagination.limit)
      toast.success(result.message)
    } catch (error) {
      console.error('Error performing bulk action:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to perform bulk action')
      throw error
    }
  }, [fetchTeachers, pagination.page, pagination.limit])

  return {
    teachers,
    isLoading,
    pagination,
    fetchTeachers,
    getTeacher,
    createTeacher,
    updateTeacher,
    deleteTeacher,
    bulkAction,
  }
}