'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, Save, User, Shield, Lock } from 'lucide-react'
import { toast } from 'sonner'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { useUsers, type CreateUserData } from '@/lib/hooks/useUsers'

// User creation form schema
const userFormSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required'),
  nameAr: z.string().optional(),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and number'),
  confirmPassword: z.string(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'STAFF']),
  languagePreference: z.enum(['en', 'ar']),
  isActive: z.boolean(),
  permissions: z.array(z.string()),
  phone: z.string().optional(),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type UserFormData = z.infer<typeof userFormSchema>

// Available permissions by role
const ROLE_PERMISSIONS = {
  SUPER_ADMIN: [
    'users.create', 'users.read', 'users.update', 'users.delete',
    'teachers.create', 'teachers.read', 'teachers.update', 'teachers.delete',
    'students.create', 'students.read', 'students.update', 'students.delete',
    'courses.create', 'courses.read', 'courses.update', 'courses.delete',
    'reports.create', 'reports.read', 'reports.update', 'reports.delete',
    'settings.create', 'settings.read', 'settings.update', 'settings.delete',
    'analytics.read', 'financial.read'
  ],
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

export default function AddUserPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const { createUser, isLoading } = useUsers()
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])

  const form = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      email: '',
      name: '',
      nameAr: '',
      password: '',
      confirmPassword: '',
      role: 'STAFF',
      languagePreference: 'en',
      isActive: true,
      permissions: [],
      phone: '',
      notes: '',
      notesAr: '',
    },
  })

  const watchedRole = form.watch('role')

  // Update available permissions when role changes
  const handleRoleChange = (newRole: string) => {
    const rolePermissions = ROLE_PERMISSIONS[newRole as keyof typeof ROLE_PERMISSIONS] || []
    setSelectedPermissions(rolePermissions)
    form.setValue('permissions', rolePermissions)
    form.setValue('role', newRole as 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'STAFF')
  }

  const handlePermissionChange = (permission: string, checked: boolean) => {
    const updatedPermissions = checked
      ? [...selectedPermissions, permission]
      : selectedPermissions.filter(p => p !== permission)
    
    setSelectedPermissions(updatedPermissions)
    form.setValue('permissions', updatedPermissions)
  }

  const onSubmit = async (data: UserFormData) => {
    try {
      const userData: CreateUserData = {
        email: data.email,
        name: data.name,
        nameAr: data.nameAr || '',
        password: data.password,
        role: data.role,
        languagePreference: data.languagePreference,
        isActive: data.isActive,
        permissions: selectedPermissions,
        phone: data.phone || '',
        notes: data.notes || '',
        notesAr: data.notesAr || '',
      }

      await createUser(userData)
      toast.success(t('users.messages.createSuccess', 'User created successfully'))
      router.push('/dashboard/users')
    } catch (error) {
      console.error('Error creating user:', error)
      toast.error(t('users.messages.createError', 'Failed to create user'))
    }
  }

  const roleOptions = [
    { value: 'STAFF', label: t('users.roles.staff', 'Staff'), icon: User },
    { value: 'MODERATOR', label: t('users.roles.moderator', 'Moderator'), icon: Shield },
    { value: 'ADMIN', label: t('users.roles.admin', 'Admin'), icon: Shield },
    { value: 'SUPER_ADMIN', label: t('users.roles.superAdmin', 'Super Admin'), icon: Shield },
  ]

  const getAllPermissions = () => {
    const allPerms = new Set<string>()
    Object.values(ROLE_PERMISSIONS).forEach(perms => 
      perms.forEach(perm => allPerms.add(perm))
    )
    return Array.from(allPerms).sort()
  }

  const getPermissionCategory = (permission: string) => {
    return permission.split('.')[0]
  }

  const getPermissionAction = (permission: string) => {
    return permission.split('.')[1]
  }

  const groupedPermissions = getAllPermissions().reduce((acc, perm) => {
    const category = getPermissionCategory(perm)
    if (!acc[category]) acc[category] = []
    acc[category].push(perm)
    return acc
  }, {} as Record<string, string[]>)

  return (
    <div className="p-6 space-y-6">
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
          <h1 className="text-2xl font-bold">{t('users.addUser', 'Add New User')}</h1>
          <p className="text-muted-foreground">
            {t('users.addUserDescription', 'Create a new user account with appropriate permissions')}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic" className="gap-2">
                <User className="h-4 w-4" />
                {t('users.tabs.basicInfo', 'Basic Info')}
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-2">
                <Lock className="h-4 w-4" />
                {t('users.tabs.security', 'Security')}
              </TabsTrigger>
              <TabsTrigger value="permissions" className="gap-2">
                <Shield className="h-4 w-4" />
                {t('users.tabs.permissions', 'Permissions')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    {t('users.basicInformation', 'Basic Information')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.name', 'Name')} *</FormLabel>
                          <FormControl>
                            <Input placeholder={t('users.namePlaceholder', 'Enter full name')} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="nameAr"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.nameAr', 'Arabic Name')}</FormLabel>
                          <FormControl>
                            <Input placeholder={t('users.nameArPlaceholder', 'Enter Arabic name')} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.email', 'Email')} *</FormLabel>
                          <FormControl>
                            <Input 
                              type="email" 
                              placeholder={t('users.emailPlaceholder', 'Enter email address')} 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.phone', 'Phone')}</FormLabel>
                          <FormControl>
                            <Input placeholder={t('users.phonePlaceholder', 'Enter phone number')} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="languagePreference"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.language', 'Language Preference')}</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t('users.selectLanguage', 'Select language')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="en">English</SelectItem>
                              <SelectItem value="ar">العربية</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel>{t('users.isActive', 'Active User')}</FormLabel>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.notes', 'Notes')}</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder={t('users.notesPlaceholder', 'Additional notes about the user')}
                              className="resize-none"
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notesAr"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.notesAr', 'Arabic Notes')}</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder={t('users.notesArPlaceholder', 'Additional notes in Arabic')}
                              className="resize-none"
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="h-5 w-5" />
                    {t('users.securitySettings', 'Security Settings')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('users.role', 'Role')} *</FormLabel>
                        <Select onValueChange={handleRoleChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('users.selectRole', 'Select user role')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {roleOptions.map((role) => (
                              <SelectItem key={role.value} value={role.value}>
                                <div className="flex items-center gap-2">
                                  <role.icon className="h-4 w-4" />
                                  {role.label}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          {t('users.roleDescription', 'Select the appropriate role for this user')}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.password', 'Password')} *</FormLabel>
                          <FormControl>
                            <Input 
                              type="password" 
                              placeholder={t('users.passwordPlaceholder', 'Enter secure password')} 
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            {t('users.passwordRequirements', 'Must be at least 8 characters with uppercase, lowercase, and number')}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('users.confirmPassword', 'Confirm Password')} *</FormLabel>
                          <FormControl>
                            <Input 
                              type="password" 
                              placeholder={t('users.confirmPasswordPlaceholder', 'Confirm password')} 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="permissions" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    {t('users.permissions', 'Permissions')}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {t('users.selectedRole', 'Selected Role')}: {roleOptions.find(r => r.value === watchedRole)?.label}
                    </Badge>
                    <Badge variant="secondary">
                      {selectedPermissions.length} {t('users.permissionsSelected', 'permissions selected')}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {Object.entries(groupedPermissions).map(([category, permissions]) => (
                      <div key={category} className="space-y-3">
                        <h4 className="font-medium capitalize">{t(`users.categories.${category}`, category)}</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {permissions.map((permission) => (
                            <div key={permission} className="flex items-center space-x-2">
                              <Checkbox
                                id={permission}
                                checked={selectedPermissions.includes(permission)}
                                onCheckedChange={(checked) => 
                                  handlePermissionChange(permission, checked as boolean)
                                }
                              />
                              <label 
                                htmlFor={permission}
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                              >
                                {t(`users.permissionActions.${getPermissionAction(permission)}`, getPermissionAction(permission))}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isLoading}
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Save className="mr-2 h-4 w-4" />
              {t('users.createUser', 'Create User')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}