'use client'

import { useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'

export interface Student {
  id: string
  studentId: string
  name: string
  nameAr?: string
  email: string
  phone?: string
  dateOfBirth?: Date
  enrollmentDate: Date
  avatar?: string
  address?: string
  addressAr?: string
  nationality?: string
  nationalityAr?: string
  guardianName?: string
  guardianPhone?: string
  guardianEmail?: string
  feesStatus: 'PAID' | 'PENDING' | 'OVERDUE' | 'PARTIAL'
  isActive: boolean
  notes?: string
  notesAr?: string
  createdAt: Date
  updatedAt: Date
  enrollments?: any[]
  payments?: any[]
  documents?: any[]
  _count?: {
    enrollments: number
    payments: number
    documents: number
  }
}

export interface StudentsResponse {
  students: Student[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

export interface CreateStudentData {
  studentId: string
  name: string
  nameAr?: string
  email: string
  phone?: string
  dateOfBirth?: string
  address?: string
  addressAr?: string
  nationality?: string
  nationalityAr?: string
  guardianName?: string
  guardianPhone?: string
  guardianEmail?: string
  feesStatus?: 'PAID' | 'PENDING' | 'OVERDUE' | 'PARTIAL'
  enrollmentDate?: string
  notes?: string
  notesAr?: string
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface UpdateStudentData extends Partial<CreateStudentData> {}

export interface StudentsFilters {
  page?: number
  limit?: number
  search?: string
  status?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export function useStudents() {
  useSession() // Keep session for future use
  const [students, setStudents] = useState<Student[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchStudents = useCallback(async (filters: StudentsFilters = {}) => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await fetch(`/api/students?${params}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch students')
      }

      const data: StudentsResponse = await response.json()
      setStudents(data.students)
      setPagination(data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error fetching students:', err)
    } finally {
      setLoading(false)
    }
  }, []) // Empty dependency array since this function doesn't depend on any props or state

  const getStudent = async (id: string): Promise<Student | null> => {
    try {
      setError(null)
      const response = await fetch(`/api/students/${id}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch student')
      }

      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error fetching student:', err)
      return null
    }
  }

  const createStudent = async (data: CreateStudentData): Promise<Student | null> => {
    try {
      setError(null)
      const response = await fetch('/api/students', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        // If the server returned Zod validation details or a fieldErrors map, throw a structured error
        if (response.status === 400 && (errorData.details || errorData.fieldErrors)) {
          const validationError: any = new Error('Validation failed')
          validationError.type = 'validation'
          validationError.details = errorData.details || null
          validationError.fieldErrors = errorData.fieldErrors || null
          throw validationError
        }

        throw new Error(errorData.error || 'Failed to create student')
      }

      const newStudent = await response.json()
      setStudents(prev => [newStudent, ...prev])
      return newStudent
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error creating student:', err)
      return null
    }
  }

  const updateStudent = async (id: string, data: UpdateStudentData): Promise<Student | null> => {
    try {
      setError(null)
      const response = await fetch(`/api/students/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        if (response.status === 400 && (errorData.details || errorData.fieldErrors)) {
          const validationError: any = new Error('Validation failed')
          validationError.type = 'validation'
          validationError.details = errorData.details || null
          validationError.fieldErrors = errorData.fieldErrors || null
          throw validationError
        }

        throw new Error(errorData.error || 'Failed to update student')
      }

      const updatedStudent = await response.json()
      setStudents(prev => 
        prev.map(student => 
          student.id === id ? updatedStudent : student
        )
      )
      return updatedStudent
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error updating student:', err)
      return null
    }
  }

  const deleteStudent = async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch(`/api/students/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete student')
      }

      setStudents(prev => prev.filter(student => student.id !== id))
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error deleting student:', err)
      return false
    }
  }

  const bulkAction = async (
    action: 'delete' | 'activate' | 'deactivate' | 'export',
    studentIds: string[]
  ) => {
    try {
      setError(null)
      const response = await fetch('/api/students/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, studentIds }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to perform bulk action')
      }

      const result = await response.json()
      
      if (action === 'export') {
        return result.data
      }

      // Refresh the students list for other actions
      fetchStudents()
      return result
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error performing bulk action:', err)
      return null
    }
  }

  return {
    students,
    pagination,
    loading,
    error,
    fetchStudents,
    getStudent,
    createStudent,
    updateStudent,
    deleteStudent,
    bulkAction,
    refetch: fetchStudents,
  }
}