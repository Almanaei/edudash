import { useState, useEffect } from 'react'

export interface Permission {
  id: string
  name: string
  description?: string
  userCount?: number
  createdAt: Date
  updatedAt: Date
}

export interface CreatePermissionData {
  name: string
  description?: string
}

export function usePermissions() {
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [isLoading, setIsLoading] = useState(false)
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
      setPermissions(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error fetching permissions:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const createPermission = async (data: CreatePermissionData): Promise<Permission> => {
    try {
      setError(null)
      
      const response = await fetch('/api/permissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create permission')
      }

      const newPermission = await response.json()
      setPermissions(prev => [...prev, newPermission])
      return newPermission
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
    fetchPermissions,
    createPermission,
  }
}