'use client'

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Search, MoreHorizontal, Edit, Trash2, GraduationCap, Users, Calendar, Clock, DollarSign, Download } from 'lucide-react'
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
import { useCourses, Course, CourseFilters, CreateCourseData, UpdateCourseData } from '@/lib/hooks/useCourses'
import CourseFormDialog from '@/components/courses/CourseFormDialog'
import { formatCurrency } from '@/lib/utils'

export default function CoursesPage() {
  const { t, i18n } = useTranslation(['courses', 'common'])
  const isRTL = i18n.language === 'ar'
  
  const {
    courses,
    isLoading,
    pagination,
    fetchCourses,
    createCourse,
    updateCourse,
    deleteCourse,
    bulkAction,
  } = useCourses()

  const [filters, setFilters] = useState<CourseFilters>({})
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | undefined>()
  const [deletingCourse, setDeletingCourse] = useState<Course | undefined>()
  const [searchTerm, setSearchTerm] = useState('')

  // Mock teachers data - in real app this would come from an API
  const teachers = [
    { id: '1', name: 'Dr. Ahmed Hassan', nameAr: 'د. أحمد حسن', email: 'ahmed@example.com' },
    { id: '2', name: 'Prof. Sarah Wilson', nameAr: 'أ. سارة ويلسون', email: 'sarah@example.com' },
    { id: '3', name: 'Dr. Mohammed Ali', nameAr: 'د. محمد علي', email: 'mohammed@example.com' },
  ]

  useEffect(() => {
    fetchCourses(1, 10, filters)
  }, [fetchCourses, filters])

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setFilters(prev => ({ ...prev, search: value }))
  }

  const handleFilterChange = (key: keyof CourseFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value === 'all' ? undefined : value }))
  }

  const handleSelectCourse = (courseId: string) => {
    setSelectedCourses(prev =>
      prev.includes(courseId)
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    )
  }

  const handleSelectAll = () => {
    setSelectedCourses(
      selectedCourses.length === courses.length
        ? []
        : courses.map(course => course.id)
    )
  }

  const handleEdit = (course: Course) => {
    setEditingCourse(course)
    setShowFormDialog(true)
  }

  const handleDelete = (course: Course) => {
    setDeletingCourse(course)
  }

  const confirmDelete = async () => {
    if (deletingCourse) {
      await deleteCourse(deletingCourse.id)
      setDeletingCourse(undefined)
    }
  }

  const handleFormSubmit = async (data: CreateCourseData | UpdateCourseData) => {
    if (editingCourse) {
      await updateCourse(editingCourse.id, data as UpdateCourseData)
    } else {
      await createCourse(data as CreateCourseData)
    }
    setShowFormDialog(false)
    setEditingCourse(undefined)
  }

  const handleBulkAction = async (action: 'activate' | 'deactivate' | 'delete' | 'export') => {
    if (selectedCourses.length === 0) return

    if (action === 'export') {
      const exportData = await bulkAction({ action, courseIds: selectedCourses })
      // Handle export data - could download as CSV
      console.log('Export data:', exportData)
    } else {
      await bulkAction({ action, courseIds: selectedCourses })
      setSelectedCourses([])
    }
  }

  const getLevelBadge = (level: string) => {
    const variants = {
      BEGINNER: 'secondary',
      INTERMEDIATE: 'default',
      ADVANCED: 'destructive',
    } as const

    return (
      <Badge variant={variants[level as keyof typeof variants] || 'secondary'}>
        {t(level.toLowerCase())}
      </Badge>
    )
  }

  const getStatusBadge = (isActive: boolean) => (
    <Badge variant={isActive ? 'default' : 'secondary'}>
      {isActive ? t('active') : t('inactive')}
    </Badge>
  )

  if (isLoading && courses.length === 0) {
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
            {t('courseManagementDescription')}
          </p>
        </div>
        <Button onClick={() => setShowFormDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t('addCourse')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('totalCourses')}</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pagination.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('activeCourses')}</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {courses.filter(c => c.isActive).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('totalStudentsEnrolled')}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {courses.reduce((total, course) => total + (course._count?.enrollments || 0), 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('averageCourseFee')}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                courses.length > 0 
                  ? courses.reduce((total, course) => total + course.fee, 0) / courses.length 
                  : 0
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder={t('searchCourses')}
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
        <Select onValueChange={(value) => handleFilterChange('level', value)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t('filterByLevel')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common:all')}</SelectItem>
            <SelectItem value="BEGINNER">{t('beginner')}</SelectItem>
            <SelectItem value="INTERMEDIATE">{t('intermediate')}</SelectItem>
            <SelectItem value="ADVANCED">{t('advanced')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bulk Actions */}
      {selectedCourses.length > 0 && (
        <div className="flex flex-wrap gap-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <span className="text-sm text-blue-700 dark:text-blue-300">
            {t('selectedCoursesCount', { count: selectedCourses.length })}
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

      {/* Courses Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={selectedCourses.length === courses.length && courses.length > 0}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead>{t('courseCode')}</TableHead>
              <TableHead>{isRTL ? t('nameAr') : t('nameEn')}</TableHead>
              <TableHead>{t('teacher')}</TableHead>
              <TableHead>{t('level')}</TableHead>
              <TableHead>{t('duration')}</TableHead>
              <TableHead>{t('fee')}</TableHead>
              <TableHead>{t('enrolledStudents')}</TableHead>
              <TableHead>{t('status')}</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.map((course) => (
              <TableRow key={course.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedCourses.includes(course.id)}
                    onCheckedChange={() => handleSelectCourse(course.id)}
                  />
                </TableCell>
                <TableCell className="font-medium">{course.courseCode}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">
                      {isRTL ? course.nameAr : course.name}
                    </div>
                    {course.description && (
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {isRTL ? course.descriptionAr : course.description}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {course.teacher ? (
                    <div>
                      <div className="font-medium">
                        {isRTL ? course.teacher.nameAr : course.teacher.name}
                      </div>
                      <div className="text-sm text-gray-500">{course.teacher.email}</div>
                    </div>
                  ) : (
                    <span className="text-gray-400">{t('noTeacher')}</span>
                  )}
                </TableCell>
                <TableCell>{getLevelBadge(course.level)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-gray-400" />
                    {course.duration}h
                  </div>
                </TableCell>
                <TableCell>{formatCurrency(course.fee)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4 text-gray-400" />
                    {course._count?.enrollments || 0}/{course.maxStudents}
                  </div>
                </TableCell>
                <TableCell>{getStatusBadge(course.isActive)}</TableCell>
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
                      <DropdownMenuItem onClick={() => handleEdit(course)}>
                        <Edit className="mr-2 h-4 w-4" />
                        {t('editCourse')}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(course)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        {t('deleteCourse')}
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
            onClick={() => fetchCourses(pagination.page - 1, pagination.limit, filters)}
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
            onClick={() => fetchCourses(pagination.page + 1, pagination.limit, filters)}
          >
            {t('common:next')}
          </Button>
        </div>
      )}

      {/* Form Dialog */}
      <CourseFormDialog
        open={showFormDialog}
        onOpenChange={(open) => {
          setShowFormDialog(open)
          if (!open) setEditingCourse(undefined)
        }}
        course={editingCourse}
        onSubmit={handleFormSubmit}
        teachers={teachers}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingCourse} onOpenChange={() => setDeletingCourse(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteCourseConfirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingCourse && t('deleteCourseDescription', { 
                name: isRTL ? deletingCourse.nameAr : deletingCourse.name 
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