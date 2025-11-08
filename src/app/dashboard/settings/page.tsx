'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner } from '@/components/ui/loading'
import { useSettings, type Setting } from '@/lib/hooks/useSettings'
import { Save, Settings, Globe, User, Monitor, Palette, Bell, Shield } from 'lucide-react'
import { toast } from 'sonner'

const categoryIcons = {
  general: Settings,
  locale: Globe,
  user: User,
  system: Monitor,
  appearance: Palette,
  notifications: Bell,
  security: Shield,
}

export default function SettingsPage() {
  const { t, i18n } = useTranslation(['settings', 'common'])
  const [selectedCategory, setSelectedCategory] = useState('general')
  const [isSaving, setIsSaving] = useState(false)
  const [editedSettings, setEditedSettings] = useState<Record<string, any>>({})
  
  const { 
    settings, 
    categories,
    isLoading, 
    error, 
    updateSetting,
    getSettingValue 
  } = useSettings({ includeSystem: true })

  // Settings is already grouped by category from the hook
  const settingsByCategory = settings
  const availableCategories = categories

  const handleSettingChange = (key: string, value: any) => {
    setEditedSettings(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      
      // Save all edited settings
      const promises = Object.entries(editedSettings).map(([key, value]) => {
        return updateSetting(key, { value: value.toString() })
      })
      
      await Promise.all(promises)
      setEditedSettings({})
      toast.success(t('saved'))
    } catch (error) {
      console.error('Failed to save settings:', error)
      toast.error(t('saveFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  const getCurrentValue = (setting: Setting) => {
    if (editedSettings.hasOwnProperty(setting.key)) {
      return editedSettings[setting.key]
    }
    return getSettingValue(setting.key, i18n.language as 'en' | 'ar')
  }

  const hasUnsavedChanges = Object.keys(editedSettings).length > 0

  const renderSettingInput = (setting: Setting) => {
    const currentValue = getCurrentValue(setting)
    
    // Determine the input type based on setting key and value patterns
    const inferredType = (() => {
      if (setting.key.includes('enable') || setting.key.includes('show') || setting.key.includes('allow')) {
        return 'BOOLEAN'
      }
      if (setting.key.includes('count') || setting.key.includes('limit') || setting.key.includes('max')) {
        return 'NUMBER'
      }
      return 'TEXT'
    })()
    
    switch (inferredType) {
      case 'BOOLEAN':
        return (
          <div className="flex items-center space-x-2">
            <Switch
              checked={currentValue === 'true' || currentValue === true}
              onCheckedChange={(checked) => handleSettingChange(setting.key, checked)}
            />
            <Label htmlFor={setting.key} className="text-sm text-muted-foreground">
              {currentValue === 'true' || currentValue === true ? t('common:enabled') : t('common:disabled')}
            </Label>
          </div>
        )
      
      case 'NUMBER':
        return (
          <Input
            type="number"
            value={currentValue || ''}
            onChange={(e) => handleSettingChange(setting.key, e.target.value)}
            placeholder={setting.value}
          />
        )
      
      case 'TEXT':
        if (setting.key.includes('description') || setting.key.includes('message')) {
          return (
            <Textarea
              value={currentValue || ''}
              onChange={(e) => handleSettingChange(setting.key, e.target.value)}
              placeholder={setting.value}
              rows={3}
            />
          )
        }
        return (
          <Input
            type="text"
            value={currentValue || ''}
            onChange={(e) => handleSettingChange(setting.key, e.target.value)}
            placeholder={setting.value}
          />
        )
      
      default:
        return (
          <Input
            type="text"
            value={currentValue || ''}
            onChange={(e) => handleSettingChange(setting.key, e.target.value)}
            placeholder={setting.value}
          />
        )
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center text-red-500 p-8">
        <p>{t('loadError')}: {error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('description')}</p>
        </div>
        
        {hasUnsavedChanges && (
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <LoadingSpinner size="sm" className="mr-2" />}
            <Save className="h-4 w-4 mr-2" />
            {t('common:save')}
          </Button>
        )}
      </div>

      <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 md:grid-cols-7">
          {availableCategories.map((category) => {
            const Icon = categoryIcons[category as keyof typeof categoryIcons] || Settings
            return (
              <TabsTrigger key={category} value={category} className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                {t(`categories.${category}`)}
              </TabsTrigger>
            )
          })}
        </TabsList>

        {availableCategories.map((category) => (
          <TabsContent key={category} value={category} className="space-y-4">
            <div className="grid gap-4">
              {settingsByCategory[category].map((setting) => (
                <Card key={setting.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          {setting.key}
                          {setting.isSystem && (
                            <Badge variant="secondary" className="text-xs">
                              {t('system')}
                            </Badge>
                          )}
                        </CardTitle>
                        {setting.description && (
                          <CardDescription className="mt-1">
                            {setting.description}
                          </CardDescription>
                        )}
                      </div>
                      <Badge variant="outline">
                        {setting.key.includes('enable') || setting.key.includes('show') ? 'BOOLEAN' : 
                         setting.key.includes('count') || setting.key.includes('limit') ? 'NUMBER' : 'TEXT'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Label htmlFor={setting.key} className="text-sm font-medium">
                        {t('currentValue')}
                      </Label>
                      {renderSettingInput(setting)}
                      <p className="text-xs text-muted-foreground">
                        {t('defaultValue')}: {setting.value}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {settingsByCategory[category].length === 0 && (
                <Card>
                  <CardContent className="text-center py-8 text-muted-foreground">
                    {t('noSettingsInCategory')}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {availableCategories.length === 0 && (
        <Card>
          <CardContent className="text-center py-12 text-muted-foreground">
            <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t('noSettings')}</p>
          </CardContent>
        </Card>
      )}

      {/* Save reminder */}
      {hasUnsavedChanges && (
        <div className="fixed bottom-4 right-4">
          <Card className="shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 bg-orange-500 rounded-full animate-pulse" />
                <p className="text-sm">{t('unsavedChanges')}</p>
                <Button size="sm" onClick={handleSave} disabled={isSaving}>
                  {isSaving && <LoadingSpinner size="sm" className="mr-2" />}
                  {t('common:save')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}