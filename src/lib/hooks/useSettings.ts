import { useState, useEffect, useCallback } from 'react'

export interface Setting {
  id: string
  key: string
  value: string
  valueAr?: string
  description?: string
  descriptionAr?: string
  category: string
  isSystem: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateSettingData {
  key: string
  value: string
  valueAr?: string
  description?: string
  descriptionAr?: string
  category?: string
  isSystem?: boolean
}

export interface UpdateSettingData {
  value?: string
  valueAr?: string
  description?: string
  descriptionAr?: string
  category?: string
}

interface UseSettingsProps {
  category?: string
  includeSystem?: boolean
}

export function useSettings({ 
  category, 
  includeSystem = false 
}: UseSettingsProps = {}) {
  const [settings, setSettings] = useState<Record<string, Setting[]>>({})
  const [categories, setCategories] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSettings = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      const params = new URLSearchParams({
        ...(category && { category }),
        ...(includeSystem && { includeSystem: 'true' }),
      })

      const response = await fetch(`/api/settings?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch settings')
      }

      const data = await response.json()
      setSettings(data.settings)
      setCategories(data.categories)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [category, includeSystem])

  const createSetting = async (settingData: CreateSettingData) => {
    try {
      setError(null)
      
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settingData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create setting')
      }

      const data = await response.json()
      await fetchSettings() // Refresh the list
      return data.setting
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    }
  }

  const updateSetting = async (key: string, settingData: UpdateSettingData) => {
    try {
      setError(null)
      
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ key, ...settingData }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update setting')
      }

      const data = await response.json()
      await fetchSettings() // Refresh the list
      return data.setting
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      throw err
    }
  }

  const getSetting = (key: string): Setting | undefined => {
    for (const categorySettings of Object.values(settings)) {
      const setting = categorySettings.find(s => s.key === key)
      if (setting) return setting
    }
    return undefined
  }

  const getSettingValue = (key: string, locale = 'en'): string | undefined => {
    const setting = getSetting(key)
    if (!setting) return undefined
    
    return locale === 'ar' && setting.valueAr ? setting.valueAr : setting.value
  }

  const refreshData = () => {
    fetchSettings()
  }

  useEffect(() => {
    fetchSettings()
  }, [category, includeSystem, fetchSettings])

  return {
    settings,
    categories,
    isLoading,
    error,
    createSetting,
    updateSetting,
    getSetting,
    getSettingValue,
    refreshData,
  }
}