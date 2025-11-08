'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/lib/store/useAppStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  Edit3, 
  Save, 
  X, 
  Camera,
  Shield,
  Bell,
  Globe,
  Palette,
  AlertCircle,
  Trash2,
  Upload
} from 'lucide-react'
import { useI18n } from '@/lib/hooks/useI18n'
import { toast } from 'sonner'

interface UserProfile {
  id: string
  name: string
  email: string
  phone?: string
  bio?: string
  location?: string
  role: string
  joinDate: string
  avatar?: string
  preferences: {
    language: 'en' | 'ar'
    theme: 'light' | 'dark'
    notifications: {
      email: boolean
      push: boolean
      sms: boolean
    }
    privacy: {
      profileVisible: boolean
      contactVisible: boolean
    }
  }
}

export default function ProfilePage() {
  const { data: session } = useSession()
  const { t } = useTranslation(['profile', 'common', 'settings'])
  const { language } = useI18n()
  
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('general')
  const [showRemoveDialog, setShowRemoveDialog] = useState(false)
  
  // Initialize profile with session data and localStorage
  const initializeProfile = (): UserProfile => {
    const defaultProfile: UserProfile = {
      id: session?.user?.id || '1',
      name: session?.user?.name || 'John Doe',
      email: session?.user?.email || 'john.doe@example.com',
      phone: '+1 (555) 123-4567',
      bio: 'Educational administrator with 5+ years of experience in managing academic institutions.',
      location: 'New York, USA',
      role: session?.user?.role || 'Administrator',
      joinDate: '2023-01-15',
      avatar: session?.user?.avatar,
      preferences: {
        language: language,
        theme: 'light',
        notifications: {
          email: true,
          push: true,
          sms: false
        },
        privacy: {
          profileVisible: true,
          contactVisible: false
        }
      }
    }

    // Try to load from localStorage
    if (typeof window !== 'undefined') {
      const savedProfile = localStorage.getItem('userProfile')
      if (savedProfile) {
        try {
          const parsedProfile = JSON.parse(savedProfile)
          // Merge with session data to ensure critical fields are up to date
          return {
            ...parsedProfile,
            id: session?.user?.id || parsedProfile.id,
            email: session?.user?.email || parsedProfile.email,
            role: session?.user?.role || parsedProfile.role
          }
        } catch (error) {
          console.error('Error parsing saved profile:', error)
        }
      }
    }

    return defaultProfile
  }

  const [profile, setProfile] = useState<UserProfile>(initializeProfile())
  const [editedProfile, setEditedProfile] = useState<UserProfile>(profile)

  // Save to localStorage whenever profile changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('userProfile', JSON.stringify(profile))
    }
  }, [profile])

  // Update editedProfile when profile changes
  useEffect(() => {
    setEditedProfile(profile)
  }, [profile])

  const handleEdit = () => {
    setEditedProfile(profile)
    setIsEditing(true)
  }

  const handleCancel = () => {
    setEditedProfile(profile)
    setIsEditing(false)
  }

  const handleSave = async () => {
    // Basic validation
    if (!editedProfile.name.trim()) {
      toast.error(t('common:error'), {
        description: 'Name is required'
      })
      return
    }

    if (!editedProfile.email.trim() || !editedProfile.email.includes('@')) {
      toast.error(t('common:error'), {
        description: 'Valid email is required'
      })
      return
    }

    setIsSaving(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // Update profile state and localStorage
      setProfile(editedProfile)
      
      // Update global store if available
      const { setUser, user, setLanguage, setTheme } = useAppStore.getState()
      if (setUser && user) {
        setUser({
          ...user,
          name: editedProfile.name,
          email: editedProfile.email,
          avatar: editedProfile.avatar
        })
      }
      
      // Update language and theme in global store
      if (setLanguage && editedProfile.preferences.language !== user?.languagePreference) {
        setLanguage(editedProfile.preferences.language)
      }
      
      if (setTheme) {
        setTheme(editedProfile.preferences.theme)
      }
      
      setIsEditing(false)
      
      toast.success(t('profile:updateSuccess'), {
        description: t('profile:updateSuccessDesc')
      })
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      toast.error(t('profile:updateError'), {
        description: t('profile:updateErrorDesc')
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleInputChange = (field: string, value: any) => {
    setEditedProfile(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleNestedChange = (section: string, field: string, value: any) => {
    setEditedProfile(prev => {
      if (section === 'preferences') {
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            [field]: value
          }
        }
      }
      return {
        ...prev,
        [section]: {
          ...prev[section as keyof UserProfile] as any,
          [field]: value
        }
      }
    })
  }

  const handleDeepNestedChange = (section: string, subsection: string, field: string, value: any) => {
    setEditedProfile(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof UserProfile] as any,
        [subsection]: {
          ...(prev[section as keyof UserProfile] as any)[subsection],
          [field]: value
        }
      }
    }))
  }

  const handleChangePassword = () => {
    toast.info(t('profile:security.changePasswordNotice'), {
      description: t('profile:security.changePasswordDesc')
    })
  }

  const handleTwoFactor = () => {
    toast.info(t('profile:security.twoFactorNotice'), {
      description: t('profile:security.twoFactorDesc')
    })
  }

  const handleManageSessions = () => {
    toast.info(t('profile:security.sessionsNotice'), {
      description: t('profile:security.sessionsDesc')
    })
  }

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleAvatarClick = () => {
    if (isEditing && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      processImageFile(file)
    }
  }

  const processImageFile = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error(t('common:error'), {
        description: 'Please select a valid image file'
      })
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('common:error'), {
        description: 'Image size must be less than 5MB'
      })
      return
    }

    // Create preview URL
    const reader = new FileReader()
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string
      handleInputChange('avatar', imageUrl)
      toast.success(t('profile:general.avatarUpdated'), {
        description: t('profile:general.avatarUpdatedDesc')
      })
    }
    reader.readAsDataURL(file)
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    
    if (!isEditing) return
    
    const files = event.dataTransfer.files
    if (files.length > 0) {
      processImageFile(files[0])
    }
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const handleRemoveAvatar = () => {
    handleInputChange('avatar', undefined)
    setShowRemoveDialog(false)
    toast.success(t('profile:general.avatarRemoved'), {
      description: t('profile:general.avatarRemovedDesc')
    })
  }

  const confirmRemoveAvatar = () => {
    setShowRemoveDialog(true)
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('profile:title')}</h1>
          <p className="text-muted-foreground">{t('profile:subtitle')}</p>
        </div>
        <div className="flex gap-2">
          {!isEditing ? (
            <Button onClick={handleEdit} className="flex items-center gap-2">
              <Edit3 className="h-4 w-4" />
              {t('profile:edit')}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isSaving ? t('profile:saving') : t('profile:save')}
              </Button>
              <Button
                onClick={handleCancel}
                variant="outline"
                disabled={isSaving}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                {t('common:cancel')}
              </Button>
            </div>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">{t('profile:tabs.general')}</TabsTrigger>
          <TabsTrigger value="preferences">{t('profile:tabs.preferences')}</TabsTrigger>
          <TabsTrigger value="notifications">{t('profile:tabs.notifications')}</TabsTrigger>
          <TabsTrigger value="security">{t('profile:tabs.security')}</TabsTrigger>
        </TabsList>

        {/* General Tab */}
        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                {t('profile:general.title')}
              </CardTitle>
              <CardDescription>{t('profile:general.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar Section */}
              <div className="flex items-center gap-6">
                <div 
                  className="relative group"
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                >
                  <Avatar 
                    className={`h-24 w-24 ${isEditing ? 'cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all border-2 border-dashed border-transparent hover:border-primary' : ''}`}
                    onClick={handleAvatarClick}
                  >
                    <AvatarImage src={editedProfile.avatar} alt={editedProfile.name} />
                    <AvatarFallback className="text-lg">
                      {editedProfile.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  {isEditing && (
                    <div className="absolute inset-0 bg-black bg-opacity-40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" onClick={handleAvatarClick}>
                      <div className="text-center">
                        <Camera className="h-6 w-6 text-white mx-auto" />
                        <p className="text-xs text-white mt-1">Click or drop</p>
                      </div>
                    </div>
                  )}
                  {isEditing && editedProfile.avatar && (
                    <Button
                      variant="destructive"
                      size="sm"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                      onClick={confirmRemoveAvatar}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                {isEditing && (
                  <div className="flex flex-col gap-2">
                    <Button variant="outline" size="sm" className="flex items-center gap-2" onClick={handleAvatarClick}>
                      <Upload className="h-4 w-4" />
                      {t('profile:general.uploadAvatar')}
                    </Button>
                    {editedProfile.avatar && (
                      <Button variant="outline" size="sm" className="flex items-center gap-2" onClick={confirmRemoveAvatar}>
                        <Trash2 className="h-4 w-4" />
                        {t('profile:general.removeAvatar')}
                      </Button>
                    )}
                    <p className="text-xs text-muted-foreground">
                      JPG, PNG up to 5MB<br/>
                      Drag & drop or click to upload
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t('profile:general.name')}</Label>
                  {isEditing ? (
                    <Input
                      id="name"
                      value={editedProfile.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                    />
                  ) : (
                    <div className="flex items-center gap-2 p-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{profile.name}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">{t('profile:general.email')}</Label>
                  {isEditing ? (
                    <Input
                      id="email"
                      type="email"
                      value={editedProfile.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                    />
                  ) : (
                    <div className="flex items-center gap-2 p-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{profile.email}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">{t('profile:general.phone')}</Label>
                  {isEditing ? (
                    <Input
                      id="phone"
                      value={editedProfile.phone || ''}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                    />
                  ) : (
                    <div className="flex items-center gap-2 p-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{profile.phone || t('profile:general.notProvided')}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">{t('profile:general.location')}</Label>
                  {isEditing ? (
                    <Input
                      id="location"
                      value={editedProfile.location || ''}
                      onChange={(e) => handleInputChange('location', e.target.value)}
                    />
                  ) : (
                    <div className="flex items-center gap-2 p-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{profile.location || t('profile:general.notProvided')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <Label htmlFor="bio">{t('profile:general.bio')}</Label>
                {isEditing ? (
                  <Textarea
                    id="bio"
                    value={editedProfile.bio || ''}
                    onChange={(e) => handleInputChange('bio', e.target.value)}
                    rows={3}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground p-2 bg-muted rounded-md">
                    {profile.bio || t('profile:general.noBio')}
                  </p>
                )}
              </div>

              {/* Role and Join Date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('profile:general.role')}</Label>
                  <div className="flex items-center gap-2 p-2">
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Shield className="h-3 w-3" />
                      {profile.role}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>{t('profile:general.joinDate')}</Label>
                  <div className="flex items-center gap-2 p-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{new Date(profile.joinDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                {t('profile:preferences.title')}
              </CardTitle>
              <CardDescription>{t('profile:preferences.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>{t('settings:language.title')}</Label>
                  <Select
                    value={editedProfile.preferences.language}
                    onValueChange={(value: 'en' | 'ar') => 
                      handleNestedChange('preferences', 'language', value)
                    }
                    disabled={!isEditing}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4" />
                          {t('settings:language.english')}
                        </div>
                      </SelectItem>
                      <SelectItem value="ar">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4" />
                          {t('settings:language.arabic')}
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t('settings:theme.title')}</Label>
                  <Select
                    value={editedProfile.preferences.theme}
                    onValueChange={(value: 'light' | 'dark') => 
                      handleNestedChange('preferences', 'theme', value)
                    }
                    disabled={!isEditing}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">{t('settings:theme.light')}</SelectItem>
                      <SelectItem value="dark">{t('settings:theme.dark')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-medium">{t('profile:preferences.privacy')}</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm">{t('profile:preferences.profileVisible')}</Label>
                      <p className="text-xs text-muted-foreground">
                        {t('profile:preferences.profileVisibleDesc')}
                      </p>
                    </div>
                    <Switch
                      checked={editedProfile.preferences.privacy.profileVisible}
                      onCheckedChange={(checked) =>
                        handleDeepNestedChange('preferences', 'privacy', 'profileVisible', checked)
                      }
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm">{t('profile:preferences.contactVisible')}</Label>
                      <p className="text-xs text-muted-foreground">
                        {t('profile:preferences.contactVisibleDesc')}
                      </p>
                    </div>
                    <Switch
                      checked={editedProfile.preferences.privacy.contactVisible}
                      onCheckedChange={(checked) =>
                        handleDeepNestedChange('preferences', 'privacy', 'contactVisible', checked)
                      }
                      disabled={!isEditing}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                {t('profile:notifications.title')}
              </CardTitle>
              <CardDescription>{t('profile:notifications.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm">{t('profile:notifications.email')}</Label>
                    <p className="text-xs text-muted-foreground">
                      {t('profile:notifications.emailDesc')}
                    </p>
                  </div>
                  <Switch
                    checked={editedProfile.preferences.notifications.email}
                    onCheckedChange={(checked) =>
                      handleDeepNestedChange('preferences', 'notifications', 'email', checked)
                    }
                    disabled={!isEditing}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm">{t('profile:notifications.push')}</Label>
                    <p className="text-xs text-muted-foreground">
                      {t('profile:notifications.pushDesc')}
                    </p>
                  </div>
                  <Switch
                    checked={editedProfile.preferences.notifications.push}
                    onCheckedChange={(checked) =>
                      handleDeepNestedChange('preferences', 'notifications', 'push', checked)
                    }
                    disabled={!isEditing}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm">{t('profile:notifications.sms')}</Label>
                    <p className="text-xs text-muted-foreground">
                      {t('profile:notifications.smsDesc')}
                    </p>
                  </div>
                  <Switch
                    checked={editedProfile.preferences.notifications.sms}
                    onCheckedChange={(checked) =>
                      handleDeepNestedChange('preferences', 'notifications', 'sms', checked)
                    }
                    disabled={!isEditing}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                {t('profile:security.title')}
              </CardTitle>
              <CardDescription>{t('profile:security.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {t('profile:security.notice')}
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <Button variant="outline" className="w-full" onClick={handleChangePassword}>
                  {t('profile:security.changePassword')}
                </Button>
                
                <Button variant="outline" className="w-full" onClick={handleTwoFactor}>
                  {t('profile:security.twoFactor')}
                </Button>
                
                <Button variant="outline" className="w-full" onClick={handleManageSessions}>
                  {t('profile:security.sessions')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Remove Avatar Confirmation Dialog */}
      <Dialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('profile:general.removeAvatarTitle')}</DialogTitle>
            <DialogDescription>
              {t('profile:general.removeAvatarConfirm')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRemoveDialog(false)}>
              {t('common:cancel')}
            </Button>
            <Button variant="destructive" onClick={handleRemoveAvatar}>
              {t('profile:general.removeAvatar')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}