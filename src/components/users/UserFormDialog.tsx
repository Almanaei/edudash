'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { LoadingSpinner } from '@/components/ui/loading'
import { useUsers, usePermissions, type User, type CreateUserData, type UpdateUserData } from '@/lib/hooks/useUsers'

const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required'),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'STAFF']),
  languagePreference: z.enum(['en', 'ar']).default('en'),
  permissions: z.array(z.string()).optional(),
})

const updateUserSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'STAFF']).optional(),
  languagePreference: z.enum(['en', 'ar']).optional(),
  permissions: z.array(z.string()).optional(),
})

interface UserFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user?: User | null
  onSuccess?: () => void
}

export function UserFormDialog({ open, onOpenChange, user, onSuccess }: UserFormDialogProps) {
  const { t } = useTranslation(['settings', 'common'])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { createUser, updateUser } = useUsers()
  const { permissions, isLoading: permissionsLoading } = usePermissions()

  const isEditing = !!user
  const schema = isEditing ? updateUserSchema : createUserSchema

  const form = useForm<CreateUserData | UpdateUserData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      name: '',
      role: 'STAFF',
      languagePreference: 'en',
      permissions: [],
    },
  })

  // Reset form when dialog opens/closes or user changes
  useEffect(() => {
    if (open) {
      if (user) {
        form.reset({
          name: user.name,
          role: user.role,
          languagePreference: user.languagePreference as 'en' | 'ar',
          permissions: user.permissions.map(p => p.id),
        })
      } else {
        form.reset({
          email: '',
          name: '',
          role: 'STAFF',
          languagePreference: 'en',
          permissions: [],
        })
      }
    }
  }, [open, user, form])

  const onSubmit = async (data: CreateUserData | UpdateUserData) => {
    try {
      setIsSubmitting(true)
      
      if (isEditing && user) {
        await updateUser(user.id, data as UpdateUserData)
      } else {
        await createUser(data as CreateUserData)
      }
      
      onSuccess?.()
      onOpenChange(false)
    } catch (error) {
      console.error('Failed to save user:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t('settings:users.editUser') : t('settings:users.createUser')}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? t('settings:users.editUserDescription')
              : t('settings:users.createUserDescription')
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Email - only show for new users */}
            {!isEditing && (
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.email')}</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('common.name')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Role */}
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('settings:users.role')}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('settings:users.selectRole')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="STAFF">{t('settings:roles.staff')}</SelectItem>
                      <SelectItem value="MODERATOR">{t('settings:roles.moderator')}</SelectItem>
                      <SelectItem value="ADMIN">{t('settings:roles.admin')}</SelectItem>
                      <SelectItem value="SUPER_ADMIN">{t('settings:roles.superAdmin')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Language Preference */}
            <FormField
              control={form.control}
              name="languagePreference"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('settings:users.languagePreference')}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="en">{t('common.english')}</SelectItem>
                      <SelectItem value="ar">{t('common.arabic')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Permissions */}
            <FormField
              control={form.control}
              name="permissions"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">{t('settings:users.permissions')}</FormLabel>
                    <FormDescription>
                      {t('settings:users.permissionsDescription')}
                    </FormDescription>
                  </div>
                  {permissionsLoading ? (
                    <div className="flex justify-center py-4">
                      <LoadingSpinner />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 max-h-40 overflow-y-auto">
                      {permissions.map((permission) => (
                        <FormField
                          key={permission.id}
                          control={form.control}
                          name="permissions"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={permission.id}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(permission.id)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...(field.value || []), permission.id])
                                        : field.onChange(
                                            field.value?.filter((value) => value !== permission.id)
                                          )
                                    }}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel className="text-sm font-normal">
                                    {permission.name}
                                  </FormLabel>
                                  {permission.description && (
                                    <FormDescription className="text-xs">
                                      {permission.description}
                                    </FormDescription>
                                  )}
                                </div>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <LoadingSpinner size="sm" className="mr-2" />}
                {isEditing ? t('common.save') : t('common.add')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}