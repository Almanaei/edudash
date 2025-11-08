import { useState, useCallback } from 'react'
import { toast } from 'sonner'

export interface Course {
  id: string
  courseCode: string
  name: string
  nameAr: string
  description?: string
  descriptionAr?: string
  duration: number
  fee: number
  maxStudents: number
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  startDate?: string
  endDate?: string
  schedule?: any
  isActive: boolean
  createdAt: string
  updatedAt: string
  teacher?: {
    id: string
    name: string
    nameAr?: string
    email: string
    employeeId?: string
    specialization?: string
    specializationAr?: string
  }
  enrollments?: Array<{
    id: string
    student: {
      id: string
      name: string
      nameAr?: string
      email: string
      studentId: string
    }
  }>
  _count?: {
    enrollments: number
  }
}

export interface CourseFilters {
  search?: string
  status?: string
  teacherId?: string
  level?: string
}

export interface CreateCourseData {
  name: string
  nameAr: string
  description?: string
  descriptionAr?: string
  courseCode: string
  duration: number
  fee: number
  maxStudents: number
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  startDate?: string
  endDate?: string
  schedule?: any
  isActive?: boolean
  teacherId?: string
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface UpdateCourseData extends Partial<CreateCourseData> {}

export interface BulkActionData {
  action: 'activate' | 'deactivate' | 'delete' | 'export'
  courseIds: string[]
}

export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  })

  const fetchCourses = useCallback(async (
    page: number = 1,
    limit: number = 10,
    filters: CourseFilters = {}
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

      const response = await fetch(`/api/courses?${params}`)
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch courses')
      }

      const data = await response.json()
      setCourses(data.courses)
      setPagination(data.pagination)
    } catch (error) {
      console.error('Error fetching courses:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to fetch courses')
      setCourses([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getCourse = useCallback(async (id: string): Promise<Course | null> => {
    try {
      const response = await fetch(`/api/courses/${id}`)
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch course')
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching course:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to fetch course')
      return null
    }
  }, [])

  const createCourse = useCallback(async (courseData: CreateCourseData) => {
    try {
      const response = await fetch('/api/courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(courseData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create course')
      }

      const newCourse = await response.json()
      setCourses(prev => [newCourse, ...prev])
      toast.success('Course created successfully')
      return newCourse
    } catch (error) {
      console.error('Error creating course:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create course')
      throw error
    }
  }, [])

  const updateCourse = useCallback(async (id: string, courseData: UpdateCourseData) => {
    try {
      const response = await fetch(`/api/courses/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(courseData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update course')
      }

      const updatedCourse = await response.json()
      setCourses(prev => 
        prev.map(course => 
          course.id === id ? updatedCourse : course
        )
      )
      toast.success('Course updated successfully')
      return updatedCourse
    } catch (error) {
      console.error('Error updating course:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update course')
      throw error
    }
  }, [])

  const deleteCourse = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/courses/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete course')
      }

      setCourses(prev => prev.filter(course => course.id !== id))
      toast.success('Course deleted successfully')
    } catch (error) {
      console.error('Error deleting course:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete course')
      throw error
    }
  }, [])

  const bulkAction = useCallback(async (data: BulkActionData) => {
    try {
      const response = await fetch('/api/courses/bulk', {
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

      // Refresh courses after successful bulk action
      await fetchCourses(pagination.page, pagination.limit)
      toast.success(result.message)
    } catch (error) {
      console.error('Error performing bulk action:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to perform bulk action')
      throw error
    }
  }, [fetchCourses, pagination.page, pagination.limit])

  return {
    courses,
    isLoading,
    pagination,
    fetchCourses,
    getCourse,
    createCourse,
    updateCourse,
    deleteCourse,
    bulkAction,
  }
}