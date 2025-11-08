'use client'

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useI18n, formatDate } from '@/lib/hooks/useI18n'
import { useSearchParams, useRouter } from 'next/navigation'
import { useStudents, Student, StudentsFilters } from '@/lib/hooks/useStudents'
import { StudentFormDialog } from '@/components/students/StudentFormDialog'
import StudentImportDialog from '@/components/students/StudentImportDialog'
import StudentAdvancedFilters, { StudentFilters } from '@/components/students/StudentAdvancedFilters'
import {
  UserPlus,
  Search,
  Download,
  Upload,
  MoreHorizontal,
  Edit,
  Trash2,
  Users,
  GraduationCap,
  DollarSign,
  Calendar,
  Loader2,
  RefreshCw
} from 'lucide-react'
import { toast } from 'sonner'

export default function StudentsPage() {
  const { t } = useTranslation(['students', 'common'])
  const { language } = useI18n()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStudents, setSelectedStudents] = useState<string[]>([])
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null)
  const [advancedFilters, setAdvancedFilters] = useState<StudentFilters>({
    search: '',
    grade: [],
    section: [],
    status: [],
    course: [],
    dateRange: { from: null, to: null, type: 'registration' },
    hasDocuments: null,
    emergencyContact: null,
  })
  const [filters, setFilters] = useState<StudentsFilters>({
    page: 1,
    limit: 10,
    search: '',
    status: undefined,
    sortBy: 'name',
    sortOrder: 'asc'
  })

  const {
    students,
    pagination,
    loading,
    error,
    fetchStudents,
    createStudent,
    updateStudent,
    deleteStudent,
    bulkAction
  } = useStudents()

  const searchParams = useSearchParams()
  const router = useRouter()

  // Fetch students on mount and when filters change
  useEffect(() => {
    fetchStudents(filters)
  }, [filters, fetchStudents]) // fetchStudents is now memoized with useCallback

  // Update search filter with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchTerm, page: 1 }))
    }, 300)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // If the URL includes ?modal=add, open the Add Student dialog (route-driven modal)
  useEffect(() => {
    const modal = searchParams?.get?.('modal')
    if (modal === 'add') {
      setEditingStudent(null)
      setFormDialogOpen(true)
      // Remove the query param without adding to history
      try {
        router.replace('/dashboard/students')
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (_e) {
        // ignore
      }
    }
  }, [searchParams, router])

  const handleCreateStudent = async (data: any) => {
    try {
      await createStudent(data)
      setFormDialogOpen(false)
      toast.success(t('students:studentCreatedSuccess'))
      fetchStudents(filters) // Refresh list
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      toast.error(t('students:studentCreatedError'))
    }
  }

  const handleUpdateStudent = async (data: any) => {
    if (!editingStudent) return
    try {
      await updateStudent(editingStudent.id, data)
      setFormDialogOpen(false)
      setEditingStudent(null)
      toast.success(t('students:studentUpdatedSuccess'))
      fetchStudents(filters) // Refresh list
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      toast.error(t('students:studentUpdatedError'))
    }
  }

  const handleDeleteStudent = async () => {
    if (!studentToDelete) return
    try {
      await deleteStudent(studentToDelete.id)
      setDeleteDialogOpen(false)
      setStudentToDelete(null)
      toast.success(t('students:studentDeletedSuccess'))
      fetchStudents(filters) // Refresh list
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      toast.error(t('students:studentDeletedError'))
    }
  }

  const handleImportComplete = (result: any) => {
    if (result.success) {
      toast.success(t('students:import.success.message', { count: result.successfulRows }))
      fetchStudents(filters) // Refresh list
    } else {
      toast.error(t('students:import.error.title'))
    }
    setImportDialogOpen(false)
  }

  const handleExport = async () => {
    try {
      // Export all students or apply current filters
      const url = new URL('/api/students/export', window.location.origin);
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      // Get the blob and trigger download
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `students_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);
      
      toast.success(t('students:exportSuccess'));
    } catch (error) {
      console.error('Export error:', error);
      toast.error(t('students:bulkExportError'));
    }
  }

  const handleBulkAction = async (action: 'delete' | 'activate' | 'deactivate' | 'export') => {
    if (selectedStudents.length === 0) {
      toast.error(t('students:selectStudentsFirst'))
      return
    }

    try {
      if (action === 'export') {
        // Use the export API for selected students
        const response = await fetch('/api/students/export', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ studentIds: selectedStudents, format: 'csv' })
        });

        if (!response.ok) {
          throw new Error('Export failed');
        }

        // Get the blob and trigger download
        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `students_selected_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(downloadUrl);
        
        setSelectedStudents([]);
        toast.success(t('students:bulkExportSuccess'));
        return;
      }

      // Handle other bulk actions (delete, activate, deactivate)
      const result = await bulkAction(action, selectedStudents)
      if (result.success) {
        // Handle export data
        const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `students-${action}-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
      setSelectedStudents([])
      toast.success(t(`students:bulk${action.charAt(0).toUpperCase() + action.slice(1)}Success`))
      fetchStudents(filters) // Refresh list
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      toast.error(t(`students:bulk${action.charAt(0).toUpperCase() + action.slice(1)}Error`))
    }
  }

  const handleSelectStudent = (studentId: string) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    )
  }

  const handleSelectAll = () => {
    setSelectedStudents(
      selectedStudents.length === students.length 
        ? [] 
        : students.map(student => student.id)
    )
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      PAID: 'default',
      PENDING: 'secondary',
      OVERDUE: 'destructive',
      PARTIAL: 'outline',
    } as const

    return (
      <Badge variant={variants[status as keyof typeof variants]}>
        {t(`students:${status.toLowerCase()}`)}
      </Badge>
    )
  }

  const getStudentInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('students:title')}
          </h1>
          <p className="text-muted-foreground">
            {t('students:addStudentDescription')}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => fetchStudents(filters)}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {t('common:refresh')}
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={students.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            {t('common:export')}
          </Button>
          <Button
            variant="outline"
            onClick={() => setImportDialogOpen(true)}
          >
            <Upload className="h-4 w-4 mr-2" />
            {t('students:import.title')}
          </Button>
          <Button onClick={() => { setEditingStudent(null); setFormDialogOpen(true); }}>
            <UserPlus className="h-4 w-4 mr-2" />
            {t('students:addStudent')}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('common:total')} {t('students:student')}
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pagination.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('students:enrolled')}</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {students.filter(s => s.isActive).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('students:paid')}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {students.filter(s => s.feesStatus === 'PAID').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('students:overdue')}</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {students.filter(s => s.feesStatus === 'OVERDUE').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Controls */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('students:search.placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={filters.status || 'all'}
            onValueChange={(value) => setFilters(prev => ({ ...prev, status: value === 'all' ? undefined : value, page: 1 }))}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={t('students:filterByStatus')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('common:all')}</SelectItem>
              <SelectItem value="PAID">{t('students:paid')}</SelectItem>
              <SelectItem value="PENDING">{t('students:pending')}</SelectItem>
              <SelectItem value="OVERDUE">{t('students:overdue')}</SelectItem>
              <SelectItem value="PARTIAL">{t('students:partial')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Bulk Actions */}
        {selectedStudents.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {selectedStudents.length} {t('common:selected')}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkAction('export')}
            >
              <Download className="h-4 w-4 mr-2" />
              {t('common:export')}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => handleBulkAction('delete')}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {t('common:delete')}
            </Button>
          </div>
        )}
      </div>

      {/* Advanced Filters */}
      <StudentAdvancedFilters
        filters={advancedFilters}
        onFiltersChange={setAdvancedFilters}
        onExport={handleExport}
      />

      {/* Students Table */}
      <Card>
        <CardHeader>
          <CardTitle>{t('students:student')} {t('common:list')}</CardTitle>
          <CardDescription>
            {t('common:showing')} {students.length} {t('common:of')} {pagination.total} {t('students:student').toLowerCase()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : error ? (
            <div className="text-center p-8 text-destructive">
              {error}
            </div>
          ) : students.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              {t('common:noDataFound')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedStudents.length === students.length}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>{t('students:student')}</TableHead>
                    <TableHead>{t('students:studentId')}</TableHead>
                    <TableHead>{t('common:email')}</TableHead>
                    <TableHead>{t('students:enrollmentDate')}</TableHead>
                    <TableHead>{t('students:feesStatus')}</TableHead>
                    <TableHead>{t('common:status')}</TableHead>
                    <TableHead className="text-right">{t('common:actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedStudents.includes(student.id)}
                          onCheckedChange={() => handleSelectStudent(student.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={student.avatar} />
                            <AvatarFallback>
                              {getStudentInitials(student.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{student.name}</div>
                            {student.phone && (
                              <div className="text-sm text-muted-foreground">
                                {student.phone}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-sm">{student.studentId}</code>
                      </TableCell>
                      <TableCell>{student.email}</TableCell>
                      <TableCell>
                        {formatDate(student.enrollmentDate, language as 'en' | 'ar')}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(student.feesStatus)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={student.isActive ? 'default' : 'secondary'}>
                          {student.isActive ? t('common:active') : t('common:inactive')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>{t('common:actions')}</DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() => {
                                setEditingStudent(student)
                                setFormDialogOpen(true)
                              }}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              {t('common:edit')}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => {
                                setStudentToDelete(student)
                                setDeleteDialogOpen(true)
                              }}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              {t('common:delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  {t('common:showing')} {(pagination.page - 1) * pagination.limit + 1} {t('common:to')} {Math.min(pagination.page * pagination.limit, pagination.total)} {t('common:of')} {pagination.total} {t('common:results')}
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{t('common:rowsPerPage')}</span>
                    <Select
                      value={filters.limit?.toString() || '10'}
                      onValueChange={(value: string) => setFilters(prev => ({ ...prev, limit: parseInt(value), page: 1 }))}
                    >
                      <SelectTrigger className="h-8 w-[70px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent side="top">
                        {[10, 20, 30, 50, 100].map((pageSize) => (
                          <SelectItem key={pageSize} value={`${pageSize}`}>
                            {pageSize}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFilters(prev => ({ ...prev, page: prev.page! - 1 }))}
                      disabled={!pagination.hasPrev || loading}
                    >
                      {t('common:previous')}
                    </Button>
                    <span className="text-sm">
                      {pagination.page} {t('common:of')} {pagination.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFilters(prev => ({ ...prev, page: prev.page! + 1 }))}
                      disabled={!pagination.hasNext || loading}
                    >
                      {t('common:next')}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <StudentFormDialog
        open={formDialogOpen}
        onOpenChange={(open) => {
          setFormDialogOpen(open)
          if (!open) setEditingStudent(null)
        }}
        student={editingStudent}
        onSubmit={editingStudent ? handleUpdateStudent : handleCreateStudent}
        loading={loading}
      />

      <StudentImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImportComplete={handleImportComplete}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('students:deleteStudentConfirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('students:deleteStudentDescription', { name: studentToDelete?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common:cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteStudent}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('common:delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}