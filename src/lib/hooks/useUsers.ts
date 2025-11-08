import { useState, useEffect, useCallback } from 'react'

export * from './usePermissions'

export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'STAFF'
  languagePreference: string
  createdAt: string
  updatedAt: string
  permissions: Permission[]
  _count: {
    sessions: number
  }
}

export interface Permission {
  id: string
  name: string
  description?: string
}

export interface CreateUserData {
  email: string
  name: string
  nameAr?: string
  password: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'STAFF'
  languagePreference?: 'en' | 'ar'
  isActive?: boolean
  permissions?: string[]
  phone?: string
  notes?: string
  notesAr?: string
}

export interface UpdateUserData {
  name?: string
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'STAFF'
  languagePreference?: 'en' | 'ar'
  permissions?: string[]
}

interface UseUsersProps {
  page?: number
  limit?: number
  search?: string
  role?: string
}

export function useUsers({ 
  page = 1, 
  limit = 10, 
  search = '', 
  role = '' 
}: UseUsersProps = {}) {
  const [users, setUsers] = useState<User[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchUsers = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
        ...(role && { role }),
      })

      const response = await fetch(`/api/users?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }

      const data = await response.json()
      setUsers(data.users)
      setPagination(data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [page, limit, search, role])

  const createUser = async (userData: CreateUserData) => {
    try {
      setError(null)
      
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create user')
      }

      const data = await response.json()
      await fetchUsers() // Refresh the list
      return data.user
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    }
  }

  const updateUser = async (userId: string, userData: UpdateUserData) => {
    try {
      setError(null)
      
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update user')
      }

      const data = await response.json()
      await fetchUsers() // Refresh the list
      return data.user
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    }
  }

  const deleteUser = async (userId: string) => {
    try {
      setError(null)
      
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete user')
      }

      await fetchUsers() // Refresh the list
      return true
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    }
  }

  const getUser = async (userId: string) => {
    try {
      setError(null)
      
      const response = await fetch(`/api/users/${userId}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch user')
      }

      const data = await response.json()
      return data.user
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    }
  }

  const refreshData = () => {
    fetchUsers()
  }

  useEffect(() => {
    fetchUsers()
  }, [page, limit, search, role, fetchUsers])

  return {
    users,
    pagination,
    isLoading,
    error,
    createUser,
    updateUser,
    deleteUser,
    getUser,
    refreshData,
  }
}

export function usePermissions() {
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPermissions = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch('/api/permissions')
      
      if (!response.ok) {
        throw new Error('Failed to fetch permissions')
      }

      const data = await response.json()
      setPermissions(data.permissions)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const createPermission = async (permissionData: { name: string; description?: string }) => {
    try {
      setError(null)
      
      const response = await fetch('/api/permissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(permissionData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create permission')
      }

      const data = await response.json()
      await fetchPermissions() // Refresh the list
      return data.permission
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    }
  }

  useEffect(() => {
    fetchPermissions()
  }, [])

  return {
    permissions,
    isLoading,
    error,
    createPermission,
    refreshData: fetchPermissions,
  }
}