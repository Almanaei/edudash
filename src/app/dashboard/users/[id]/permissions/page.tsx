'use client'

import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter, useParams } from 'next/navigation'
import { 
  Shield, 
  ArrowLeft,
  Save,
  RefreshCw,
  Crown,
  User as UserIcon,
  UserCheck,
  Lock,
  Unlock
} from 'lucide-react'
import Image from 'next/image'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { useUsers } from '@/lib/hooks/useUsers'
import { usePermissions } from '@/lib/hooks/usePermissions'
import { toast } from 'sonner'

// Permission categories
const PERMISSION_CATEGORIES = {
  users: {
    label: 'User Management',
    description: 'Manage system users and their access',
    permissions: ['users.create', 'users.read', 'users.update', 'users.delete']
  },
  teachers: {
    label: 'Teacher Management',
    description: 'Manage teachers and their profiles',
    permissions: ['teachers.create', 'teachers.read', 'teachers.update', 'teachers.delete']
  },
  students: {
    label: 'Student Management',
    description: 'Manage students and their profiles',
    permissions: ['students.create', 'students.read', 'students.update', 'students.delete']
  },
  courses: {
    label: 'Course Management',
    description: 'Manage courses and curriculum',
    permissions: ['courses.create', 'courses.read', 'courses.update', 'courses.delete']
  },
  reports: {
    label: 'Reports',
    description: 'Generate and manage reports',
    permissions: ['reports.read', 'reports.create']
  },
  analytics: {
    label: 'Analytics',
    description: 'View analytics and statistics',
    permissions: ['analytics.read']
  },
  financial: {
    label: 'Financial',
    description: 'Access financial data and payments',
    permissions: ['financial.read']
  },
  settings: {
    label: 'System Settings',
    description: 'Configure system settings',
    permissions: ['settings.read', 'settings.update']
  }
}

export default function UserPermissionsEditPage() {
  const { t } = useTranslation('settings')
  const router = useRouter()
  const params = useParams()
  const userId = params?.id as string

  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['users'])
  const [isLoading, setIsLoading] = useState(false)
  const [user, setUser] = useState<any>(null)

  const { permissions: _permissions } = usePermissions()
  const { updateUser } = useUsers()

  // Fetch user data
  useEffect(() => {
    const fetchUser = async () => {
      if (!userId) return
      
      try {
        const response = await fetch(`/api/users/${userId}`)
        if (!response.ok) throw new Error('Failed to fetch user')
        
        const data = await response.json()
        setUser(data.user)
        setSelectedPermissions(data.user.permissions?.map((p: any) => p.name) || [])
      } catch (error) {
        console.error('Error fetching user:', error)
        toast.error(t('users.messages.fetchUserError', 'Failed to fetch user data'))
        router.push('/dashboard/users/permissions')
      }
    }

    fetchUser()
  }, [userId, t, router])

  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => 
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  // Toggle permission selection
  const togglePermission = (permissionName: string) => {
    setSelectedPermissions(prev => 
      prev.includes(permissionName)
        ? prev.filter(p => p !== permissionName)
        : [...prev, permissionName]
    )
  }

  // Save permissions
  const savePermissions = async () => {
    if (!userId) return

    setIsLoading(true)
    try {
      await updateUser(userId, { permissions: selectedPermissions })
      toast.success(t('users.messages.permissionsUpdated', 'Permissions updated successfully'))
      router.push('/dashboard/users/permissions')
    } catch (error) {
      console.error('Error updating permissions:', error)
      toast.error(t('users.messages.permissionsUpdateError', 'Failed to update permissions'))
    } finally {
      setIsLoading(false)
    }
  }

  // Get role icon
  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return Crown
      case 'ADMIN': return Shield
      case 'MODERATOR': return UserCheck
      case 'STAFF': return UserIcon
      default: return UserIcon
    }
  }

  // Get role color
  const getRoleColor = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'ADMIN': return 'bg-red-100 text-red-800 border-red-200'
      case 'MODERATOR': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'STAFF': return 'bg-gray-100 text-gray-800 border-gray-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => router.push('/dashboard/users/permissions')}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('common.back', 'Back')}
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Shield className="h-6 w-6" />
              {t('users.permissionsManagement.editUserPermissions', 'Edit User Permissions')}
            </h1>
            <p className="text-muted-foreground">
              {t('users.permissionsManagement.editDescription', 'Manage permissions for {{userName}}', { userName: user.name })}
            </p>
          </div>
        </div>
        <Button onClick={savePermissions} disabled={isLoading} className="gap-2">
          {isLoading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {t('common.save', 'Save')}
        </Button>
      </div>

      {/* User Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              {user.avatar ? (
                <Image src={user.avatar} alt={user.name} width={40} height={40} className="h-10 w-10 rounded-full" />
              ) : (
                <UserIcon className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="font-medium">{user.name}</div>
              <div className="text-sm text-muted-foreground">{user.email}</div>
            </div>
            <Badge variant="outline" className={getRoleColor(user.role)}>
              {React.createElement(getRoleIcon(user.role), { className: "h-3 w-3 mr-1" })}
              {user.role}
            </Badge>
          </CardTitle>
          <CardDescription>
            {t('users.permissionsManagement.currentPermissions', 'Current permissions: {{count}}', { count: selectedPermissions.length })}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Permissions Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            {t('users.permissionsManagement.availablePermissions', 'Available Permissions')}
          </CardTitle>
          <CardDescription>
            {t('users.permissionsManagement.selectPermissions', 'Select the permissions to grant to this user')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.entries(PERMISSION_CATEGORIES).map(([category, config]) => (
            <Collapsible
              key={category}
              open={expandedCategories.includes(category)}
              onOpenChange={() => toggleCategory(category)}
            >
              <CollapsibleTrigger asChild>
                <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent cursor-pointer">
                  <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5" />
                    <div>
                      <div className="font-medium">{t(`users.categories.${category}`, config.label)}</div>
                      <div className="text-sm text-muted-foreground">{config.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {selectedPermissions.filter(p => config.permissions.includes(p)).length} / {config.permissions.length}
                    </Badge>
                    {expandedCategories.includes(category) ? (
                      <Unlock className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="px-4 pb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                  {config.permissions.map((permission) => (
                    <div key={permission} className="flex items-center space-x-3 p-3 border rounded-lg">
                      <Checkbox
                        id={permission}
                        checked={selectedPermissions.includes(permission)}
                        onCheckedChange={() => togglePermission(permission)}
                      />
                      <label htmlFor={permission} className="flex-1 cursor-pointer">
                        <div className="font-medium text-sm">
                          {t(`users.permissionActions.${permission.split('.')[1]}`, permission.split('.')[1])}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {permission}
                        </div>
                      </label>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}