'use client'

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Search, MoreHorizontal, Edit, Trash2, Users, GraduationCap, Briefcase, Calendar, Download } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { useTeachers, Teacher, TeacherFilters, CreateTeacherData, UpdateTeacherData } from '@/lib/hooks/useTeachers'
import TeacherFormDialog from '@/components/teachers/TeacherFormDialog'
import { formatDate } from '@/lib/utils'

export default function TeachersPage() {
  const { t, i18n } = useTranslation(['teachers', 'common'])
  const isRTL = i18n.language === 'ar'
  
  const {
    teachers,
    isLoading,
    pagination,
    fetchTeachers,
    createTeacher,
    updateTeacher,
    deleteTeacher,
    bulkAction,
  } = useTeachers()

  const [filters, setFilters] = useState<TeacherFilters>({})
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>([])
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [editingTeacher, setEditingTeacher] = useState<Teacher | undefined>()
  const [deletingTeacher, setDeletingTeacher] = useState<Teacher | undefined>()
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchTeachers(1, 10, filters)
  }, [fetchTeachers, filters])

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setFilters(prev => ({ ...prev, search: value }))
  }

  const handleFilterChange = (key: keyof TeacherFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value === 'all' ? undefined : value }))
  }

  const handleSelectTeacher = (teacherId: string) => {
    setSelectedTeachers(prev =>
      prev.includes(teacherId)
        ? prev.filter(id => id !== teacherId)
        : [...prev, teacherId]
    )
  }

  const handleSelectAll = () => {
    setSelectedTeachers(
      selectedTeachers.length === teachers.length
        ? []
        : teachers.map(teacher => teacher.id)
    )
  }

  const handleEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher)
    setShowFormDialog(true)
  }

  const handleDelete = (teacher: Teacher) => {
    setDeletingTeacher(teacher)
  }

  const confirmDelete = async () => {
    if (deletingTeacher) {
      await deleteTeacher(deletingTeacher.id)
      setDeletingTeacher(undefined)
    }
  }

  const handleFormSubmit = async (data: CreateTeacherData | UpdateTeacherData) => {
    if (editingTeacher) {
      await updateTeacher(editingTeacher.id, data as UpdateTeacherData)
    } else {
      await createTeacher(data as CreateTeacherData)
    }
    setShowFormDialog(false)
    setEditingTeacher(undefined)
  }

  const handleBulkAction = async (action: 'activate' | 'deactivate' | 'delete' | 'export') => {
    if (selectedTeachers.length === 0) return

    if (action === 'export') {
      const exportData = await bulkAction({ action, teacherIds: selectedTeachers })
      // Handle export data - could download as CSV
      console.log('Export data:', exportData)
    } else {
      await bulkAction({ action, teacherIds: selectedTeachers })
      setSelectedTeachers([])
    }
  }

  const getStatusBadge = (isActive: boolean) => (
    <Badge variant={isActive ? 'default' : 'secondary'}>
      {isActive ? t('active') : t('inactive')}
    </Badge>
  )

  const getExperienceBadge = (experience?: number) => {
    if (!experience) return <span className="text-gray-400">{t('noExperience')}</span>
    
    let variant: 'secondary' | 'default' | 'destructive' = 'secondary'
    if (experience >= 10) variant = 'destructive'
    else if (experience >= 5) variant = 'default'

    return (
      <Badge variant={variant}>
        {t('yearsExperience', { years: experience })}
      </Badge>
    )
  }

  if (isLoading && teachers.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            {t('title')}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t('teacherManagementDescription')}
          </p>
        </div>
        <Button onClick={() => setShowFormDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t('addTeacher')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('totalTeachers')}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pagination.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('activeTeachers')}</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {teachers.filter(t => t.isActive).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('totalCourses')}</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {teachers.reduce((total, teacher) => total + (teacher._count?.courses || 0), 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('averageExperience')}</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {teachers.length > 0 
                ? Math.round(
                    teachers.reduce((total, teacher) => total + (teacher.experience || 0), 0) / teachers.length
                  )
                : 0
              } {t('years')}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder={t('searchTeachers')}
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select onValueChange={(value) => handleFilterChange('status', value)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t('filterByStatus')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common:all')}</SelectItem>
            <SelectItem value="ACTIVE">{t('active')}</SelectItem>
            <SelectItem value="INACTIVE">{t('inactive')}</SelectItem>
          </SelectContent>
        </Select>
        <Select onValueChange={(value) => handleFilterChange('specialization', value)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t('filterBySpecialization')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common:all')}</SelectItem>
            <SelectItem value="Mathematics">{t('mathematics')}</SelectItem>
            <SelectItem value="Physics">{t('physics')}</SelectItem>
            <SelectItem value="Chemistry">{t('chemistry')}</SelectItem>
            <SelectItem value="Biology">{t('biology')}</SelectItem>
            <SelectItem value="English">{t('english')}</SelectItem>
            <SelectItem value="Arabic">{t('arabic')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bulk Actions */}
      {selectedTeachers.length > 0 && (
        <div className="flex flex-wrap gap-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <span className="text-sm text-blue-700 dark:text-blue-300">
            {t('selectedTeachersCount', { count: selectedTeachers.length })}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBulkAction('activate')}
          >
            {t('bulkActivate')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBulkAction('deactivate')}
          >
            {t('bulkDeactivate')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBulkAction('export')}
          >
            <Download className="mr-2 h-4 w-4" />
            {t('bulkExport')}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => handleBulkAction('delete')}
          >
            {t('bulkDelete')}
          </Button>
        </div>
      )}

      {/* Teachers Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={selectedTeachers.length === teachers.length && teachers.length > 0}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead>{t('employeeId')}</TableHead>
              <TableHead>{isRTL ? t('nameAr') : t('nameEn')}</TableHead>
              <TableHead>{t('email')}</TableHead>
              <TableHead>{isRTL ? t('specializationAr') : t('specializationEn')}</TableHead>
              <TableHead>{t('experience')}</TableHead>
              <TableHead>{t('assignedCourses')}</TableHead>
              <TableHead>{t('hireDate')}</TableHead>
              <TableHead>{t('status')}</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teachers.map((teacher) => (
              <TableRow key={teacher.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedTeachers.includes(teacher.id)}
                    onCheckedChange={() => handleSelectTeacher(teacher.id)}
                  />
                </TableCell>
                <TableCell className="font-medium">{teacher.employeeId}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">
                      {isRTL ? teacher.nameAr : teacher.name}
                    </div>
                    {teacher.phone && (
                      <div className="text-sm text-gray-500">{teacher.phone}</div>
                    )}
                  </div>
                </TableCell>
                <TableCell>{teacher.email}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">
                      {isRTL ? teacher.specializationAr : teacher.specialization}
                    </div>
                    {teacher.qualification && (
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {isRTL ? teacher.qualificationAr : teacher.qualification}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>{getExperienceBadge(teacher.experience)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <GraduationCap className="h-4 w-4 text-gray-400" />
                    {teacher._count?.courses || 0}
                  </div>
                </TableCell>
                <TableCell>{formatDate(teacher.hireDate)}</TableCell>
                <TableCell>{getStatusBadge(teacher.isActive)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>{t('common:actions')}</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleEdit(teacher)}>
                        <Edit className="mr-2 h-4 w-4" />
                        {t('editTeacher')}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(teacher)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        {t('deleteTeacher')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            disabled={pagination.page === 1}
            onClick={() => fetchTeachers(pagination.page - 1, pagination.limit, filters)}
          >
            {t('common:previous')}
          </Button>
          <span className="flex items-center px-4 py-2 text-sm">
            {t('common:pageOf', { 
              current: pagination.page, 
              total: pagination.totalPages 
            })}
          </span>
          <Button
            variant="outline"
            disabled={pagination.page === pagination.totalPages}
            onClick={() => fetchTeachers(pagination.page + 1, pagination.limit, filters)}
          >
            {t('common:next')}
          </Button>
        </div>
      )}

      {/* Form Dialog */}
      <TeacherFormDialog
        open={showFormDialog}
        onOpenChange={(open) => {
          setShowFormDialog(open)
          if (!open) setEditingTeacher(undefined)
        }}
        teacher={editingTeacher}
        onSubmit={handleFormSubmit}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingTeacher} onOpenChange={() => setDeletingTeacher(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteTeacherConfirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingTeacher && t('deleteTeacherDescription', { 
                name: isRTL ? deletingTeacher.nameAr : deletingTeacher.name 
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common:cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              {t('common:delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}