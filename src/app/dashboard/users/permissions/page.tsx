'use client'

import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import { 
  Shield, 
  Users, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  ArrowLeft,
  Settings,
  Crown,
  User as UserIcon,
  UserCheck,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Lock,
  Unlock,
  Eye
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { useUsers } from '@/lib/hooks/useUsers'
import { usePermissions, type Permission } from '@/lib/hooks/usePermissions'
import { toast } from 'sonner'

// Permission categories and their descriptions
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
    description: 'Manage students and their records',
    permissions: ['students.create', 'students.read', 'students.update', 'students.delete']
  },
  courses: {
    label: 'Course Management',
    description: 'Manage courses and curriculum',
    permissions: ['courses.create', 'courses.read', 'courses.update', 'courses.delete']
  },
  reports: {
    label: 'Reports & Analytics',
    description: 'Access reports and analytics',
    permissions: ['reports.create', 'reports.read', 'reports.update', 'reports.delete']
  },
  settings: {
    label: 'System Settings',
    description: 'Configure system settings',
    permissions: ['settings.create', 'settings.read', 'settings.update', 'settings.delete']
  },
  analytics: {
    label: 'Analytics',
    description: 'View analytics and insights',
    permissions: ['analytics.read']
  },
  financial: {
    label: 'Financial Management',
    description: 'Manage financial data',
    permissions: ['financial.read']
  }
}

// Role-based permission presets
const ROLE_PERMISSION_PRESETS = {
  SUPER_ADMIN: Object.values(PERMISSION_CATEGORIES).flatMap(cat => cat.permissions),
  ADMIN: [
    'users.read', 'users.update',
    'teachers.create', 'teachers.read', 'teachers.update', 'teachers.delete',
    'students.create', 'students.read', 'students.update', 'students.delete',
    'courses.create', 'courses.read', 'courses.update', 'courses.delete',
    'reports.read', 'reports.create',
    'settings.read', 'settings.update',
    'analytics.read', 'financial.read'
  ],
  MODERATOR: [
    'teachers.read', 'teachers.update',
    'students.create', 'students.read', 'students.update',
    'courses.read', 'courses.update',
    'reports.read',
    'analytics.read'
  ],
  STAFF: [
    'students.read', 'students.update',
    'courses.read',
    'reports.read'
  ]
}

export default function UserPermissionsPage() {
  const { t } = useTranslation('settings')
  const router = useRouter()
  const { users, isLoading: usersLoading, refreshData: refreshUsers, updateUser } = useUsers()
  const { permissions } = usePermissions()
  
  // State management
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [permissionFilter, setPermissionFilter] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'users' | 'permissions'>('users')
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['users'])
  const [bulkEditMode, setBulkEditMode] = useState(false)
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [showBulkDialog, setShowBulkDialog] = useState(false)
  const [bulkAction, setBulkAction] = useState<'assign' | 'remove'>('assign')

  // Filtered users based on search and role
  const filteredUsers = useMemo(() => {
    // Ensure users is an array before processing
    if (!Array.isArray(users)) {
      return []
    }
    
    return users.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           user.email.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesRole = roleFilter === 'all' || user.role === roleFilter
      
      let matchesPermission = true
      if (permissionFilter !== 'all') {
        const userPermissions = user.permissions?.map(p => p.name) || []
        matchesPermission = userPermissions.includes(permissionFilter)
      }
      
      return matchesSearch && matchesRole && matchesPermission
    })
  }, [users, searchTerm, roleFilter, permissionFilter])

  // Group permissions by category
  const groupedPermissions = useMemo(() => {
    const grouped: Record<string, Permission[]> = {}
    
    // Ensure permissions is an array before processing
    if (!Array.isArray(permissions)) {
      return grouped
    }
    
    Object.entries(PERMISSION_CATEGORIES).forEach(([category, config]) => {
      grouped[category] = permissions.filter(perm => 
        config.permissions.includes(perm.name)
      )
    })
    
    // Add ungrouped permissions
    const allCategorizedPermissions = Object.values(PERMISSION_CATEGORIES)
      .flatMap(cat => cat.permissions)
    
    const ungrouped = permissions.filter(perm => 
      !allCategorizedPermissions.includes(perm.name)
    )
    
    if (ungrouped.length > 0) {
      grouped.other = ungrouped
    }
    
    return grouped
  }, [permissions])

  // Handle user permission updates
  const updateUserPermissions = async (userId: string, newPermissions: string[]) => {
    try {
      await updateUser(userId, { permissions: newPermissions })
      toast.success(t('users.messages.permissionsUpdated', 'Permissions updated successfully'))
      await refreshUsers()
    } catch (error) {
      console.error('Error updating user permissions:', error)
      toast.error(t('users.messages.permissionsUpdateError', 'Failed to update permissions'))
    }
  }

  // Handle bulk permission assignment
  const handleBulkPermissionUpdate = async () => {
    if (selectedUsers.length === 0 || selectedPermissions.length === 0) {
      toast.error(t('users.messages.selectUsersAndPermissions', 'Please select users and permissions'))
      return
    }

    try {
      const updates = selectedUsers.map(async (userId) => {
        const user = Array.isArray(users) ? users.find(u => u.id === userId) : null
        if (!user) return

        const currentPermissions = user.permissions?.map(p => p.name) || []
        let newPermissions: string[]

        if (bulkAction === 'assign') {
          // Add new permissions without duplicates
          newPermissions = [...new Set([...currentPermissions, ...selectedPermissions])]
        } else {
          // Remove selected permissions
          newPermissions = currentPermissions.filter(p => !selectedPermissions.includes(p))
        }

        return updateUser(userId, { permissions: newPermissions })
      })

      await Promise.all(updates)
      toast.success(t('users.messages.bulkPermissionsUpdated', 'Bulk permissions updated successfully'))
      await refreshUsers()
      setShowBulkDialog(false)
      setSelectedUsers([])
      setSelectedPermissions([])
    } catch (error) {
      console.error('Error updating bulk permissions:', error)
      toast.error(t('users.messages.bulkPermissionsError', 'Failed to update bulk permissions'))
    }
  }

  // Apply role preset permissions
  const applyRolePreset = async (userId: string, role: string) => {
    const presetPermissions = ROLE_PERMISSION_PRESETS[role as keyof typeof ROLE_PERMISSION_PRESETS] || []
    await updateUserPermissions(userId, presetPermissions)
  }

  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => 
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  // Handle individual user selection
  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  // Select all filtered users
  const selectAllUsers = () => {
    const allUserIds = filteredUsers.map(user => user.id)
    setSelectedUsers(allUserIds)
  }

  // Clear all selections
  const clearAllSelections = () => {
    setSelectedUsers([])
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return Crown
      case 'ADMIN': return Shield
      case 'MODERATOR': return UserCheck
      case 'STAFF': return UserIcon
      default: return UserIcon
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'destructive'
      case 'ADMIN': return 'default'
      case 'MODERATOR': return 'secondary'
      case 'STAFF': return 'outline'
      default: return 'outline'
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('common.back', 'Back')}
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Shield className="h-6 w-6" />
              {t('users.permissionsManagement.title', 'User Permissions Management')}
            </h1>
            <p className="text-muted-foreground">
              {t('users.permissionsManagement.description', 'Manage user permissions and access control')}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshUsers()}
            disabled={usersLoading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${usersLoading ? 'animate-spin' : ''}`} />
            {t('common.refresh', 'Refresh')}
          </Button>
          
          <Button
            variant={bulkEditMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => setBulkEditMode(!bulkEditMode)}
            className="gap-2"
          >
            <Settings className="h-4 w-4" />
            {t('users.permissionsManagement.bulkEdit', 'Bulk Edit')}
          </Button>
        </div>
      </div>

      {/* View Mode Tabs */}
      <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'users' | 'permissions')}>
        <TabsList>
          <TabsTrigger value="users" className="gap-2">
            <Users className="h-4 w-4" />
            {t('users.permissionsManagement.userView', 'User View')}
          </TabsTrigger>
          <TabsTrigger value="permissions" className="gap-2">
            <Shield className="h-4 w-4" />
            {t('users.permissionsManagement.permissionView', 'Permission View')}
          </TabsTrigger>
        </TabsList>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('users.searchPlaceholder', 'Search users by name or email...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder={t('users.filterByRole', 'Filter by Role')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('common.all', 'All Roles')}</SelectItem>
              <SelectItem value="SUPER_ADMIN">{t('users.roles.superAdmin', 'Super Admin')}</SelectItem>
              <SelectItem value="ADMIN">{t('users.roles.admin', 'Admin')}</SelectItem>
              <SelectItem value="MODERATOR">{t('users.roles.moderator', 'Moderator')}</SelectItem>
              <SelectItem value="STAFF">{t('users.roles.staff', 'Staff')}</SelectItem>
            </SelectContent>
          </Select>

          <Select value={permissionFilter} onValueChange={setPermissionFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder={t('users.permissionsManagement.filterByPermission', 'Filter by Permission')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('common.all', 'All Permissions')}</SelectItem>
              {Array.isArray(permissions) && permissions.map((permission) => (
                <SelectItem key={permission.id} value={permission.name}>
                  {t(`users.permissionsManagement.${permission.name}`, permission.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Bulk Actions */}
        {bulkEditMode && (
          <Card className="border-dashed">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          selectAllUsers()
                        } else {
                          clearAllSelections()
                        }
                      }}
                    />
                    <span className="text-sm">
                      {selectedUsers.length > 0
                        ? t('users.permissionsManagement.selectedUsers', '{{count}} users selected', { count: selectedUsers.length })
                        : t('users.permissionsManagement.selectUsers', 'Select users for bulk actions')
                      }
                    </span>
                  </div>
                  
                  {selectedUsers.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearAllSelections}
                      className="gap-2"
                    >
                      <X className="h-4 w-4" />
                      {t('common.clear', 'Clear')}
                    </Button>
                  )}
                </div>

                {selectedUsers.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setBulkAction('assign')
                        setShowBulkDialog(true)
                      }}
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      {t('users.permissionsManagement.assignPermissions', 'Assign Permissions')}
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setBulkAction('remove')
                        setShowBulkDialog(true)
                      }}
                      className="gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      {t('users.permissionsManagement.removePermissions', 'Remove Permissions')}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <TabsContent value="users" className="space-y-6">
          {/* Users Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                {t('users.permissionsManagement.usersAndPermissions', 'Users & Permissions')}
              </CardTitle>
              <CardDescription>
                {t('users.permissionsManagement.usersDescription', 'Manage individual user permissions and role assignments')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin" />
                  <span className="ml-2">{t('common.loading', 'Loading...')}</span>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">
                    {t('users.noUsers', 'No users found')}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      {bulkEditMode && (
                        <TableHead className="w-12">
                          <Checkbox
                            checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                selectAllUsers()
                              } else {
                                clearAllSelections()
                              }
                            }}
                          />
                        </TableHead>
                      )}
                      <TableHead>{t('users.name', 'Name')}</TableHead>
                      <TableHead>{t('users.role', 'Role')}</TableHead>
                      <TableHead>{t('users.permissionsManagement.permissions', 'Permissions')}</TableHead>
                      <TableHead>{t('users.permissionsManagement.lastModified', 'Last Modified')}</TableHead>
                      <TableHead className="text-right">{t('common.actions', 'Actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => {
                      const RoleIcon = getRoleIcon(user.role)
                      const userPermissions = user.permissions?.map(p => p.name) || []
                      
                      return (
                        <TableRow key={user.id}>
                          {bulkEditMode && (
                            <TableCell>
                              <Checkbox
                                checked={selectedUsers.includes(user.id)}
                                onCheckedChange={() => toggleUserSelection(user.id)}
                              />
                            </TableCell>
                          )}
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                <UserIcon className="h-4 w-4" />
                              </div>
                              <div>
                                <div className="font-medium">{user.name}</div>
                                <div className="text-sm text-muted-foreground">{user.email}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getRoleBadgeVariant(user.role)} className="gap-1">
                              <RoleIcon className="h-3 w-3" />
                              {t(`users.roles.${user.role.toLowerCase()}`, user.role)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-64">
                              {userPermissions.slice(0, 3).map((permission) => (
                                <Badge key={permission} variant="outline" className="text-xs">
                                  {permission.split('.')[1]}
                                </Badge>
                              ))}
                              {userPermissions.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{userPermissions.length - 3}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(user.updatedAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <Settings className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>{t('common.actions', 'Actions')}</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => router.push(`/dashboard/users/${user.id}/permissions`)}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  {t('users.permissionsManagement.editPermissions', 'Edit Permissions')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => applyRolePreset(user.id, user.role)}
                                >
                                  <Unlock className="mr-2 h-4 w-4" />
                                  {t('users.permissionsManagement.applyRolePreset', 'Apply Role Preset')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => router.push(`/dashboard/users/${user.id}`)}
                                >
                                  <Eye className="mr-2 h-4 w-4" />
                                  {t('users.viewUser', 'View User')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-6">
          {/* Permission Categories */}
          <div className="grid gap-4">
            {Object.entries(PERMISSION_CATEGORIES).map(([category, config]) => (
              <Card key={category}>
                <Collapsible
                  open={expandedCategories.includes(category)}
                  onOpenChange={() => toggleCategory(category)}
                >
                  <CollapsibleTrigger asChild>
                    <CardHeader className="hover:bg-muted/50 cursor-pointer">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            {expandedCategories.includes(category) ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                            <Shield className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-base">
                              {t(`users.categories.${category}`, config.label)}
                            </CardTitle>
                            <CardDescription>
                              {t(`users.categories.${category}.description`, config.description)}
                            </CardDescription>
                          </div>
                        </div>
                        <Badge variant="secondary">
                          {groupedPermissions[category]?.length || 0} {t('users.permissionsManagement.permissions', 'permissions')}
                        </Badge>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent>
                      <div className="grid gap-3">
                        {groupedPermissions[category]?.map((permission) => {
                          const usersWithPermission = Array.isArray(users) ? users.filter(user => 
                            user.permissions?.some(p => p.name === permission.name)
                          ) : []
                          
                          return (
                            <div key={permission.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                  <Lock className="h-4 w-4" />
                                </div>
                                <div>
                                  <div className="font-medium">
                                    {t(`users.permissionActions.${permission.name.split('.')[1]}`, permission.name.split('.')[1])}
                                  </div>
                                  <div className="text-sm text-muted-foreground">
                                    {permission.description || t('users.permissionsManagement.noDescription', 'No description available')}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">
                                  {usersWithPermission.length} {t('common.users', 'users')}
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setPermissionFilter(permission.name)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Bulk Permission Dialog */}
      <Dialog open={showBulkDialog} onOpenChange={setShowBulkDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {bulkAction === 'assign' 
                ? t('users.permissionsManagement.assignPermissions', 'Assign Permissions')
                : t('users.permissionsManagement.removePermissions', 'Remove Permissions')
              }
            </DialogTitle>
            <DialogDescription>
              {bulkAction === 'assign'
                ? t('users.permissionsManagement.assignDescription', 'Select permissions to assign to the selected users')
                : t('users.permissionsManagement.removeDescription', 'Select permissions to remove from the selected users')
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {Object.entries(PERMISSION_CATEGORIES).map(([category, config]) => (
              <div key={category} className="space-y-2">
                <div className="font-medium flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  {t(`users.categories.${category}`, config.label)}
                </div>
                <div className="grid grid-cols-2 gap-2 ml-6">
                  {config.permissions.map((permission) => (
                    <div key={permission} className="flex items-center space-x-2">
                      <Checkbox
                        id={permission}
                        checked={selectedPermissions.includes(permission)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedPermissions(prev => [...prev, permission])
                          } else {
                            setSelectedPermissions(prev => prev.filter(p => p !== permission))
                          }
                        }}
                      />
                      <label htmlFor={permission} className="text-sm">
                        {t(`users.permissionActions.${permission.split('.')[1]}`, permission.split('.')[1])}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkDialog(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button onClick={handleBulkPermissionUpdate}>
              {bulkAction === 'assign' ? t('users.permissionsManagement.assign', 'Assign') : t('users.permissionsManagement.remove', 'Remove')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
