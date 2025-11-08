'use client'

import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useI18n } from '@/lib/hooks/useI18n'
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts'
import { 
  Calendar,
  Users,
  BookOpen,
  UserCheck,
  TrendingUp,
  GraduationCap,
  Award,
  Target,
  Download,
  Filter,
  RefreshCw,
  BarChart3,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { formatNumber, formatDate, formatDateTime, formatCurrency } from '@/lib/utils'

// Types
interface PerformanceSummary {
  totalEnrollments: number
  activeEnrollments: number
  completedEnrollments: number
  completionRate: number
  totalStudents: number
  totalCourses: number
  totalTeachers: number
}

interface GradeDistribution {
  grade: string
  count: number
  percentage: number
}

interface CoursePerformance {
  courseId: string
  courseName: string
  totalStudents: number
  completedStudents: number
  completionRate: number
  averageGrade: number
}

interface TeacherPerformance {
  teacherId: string
  teacherName: string
  totalStudents: number
  completedStudents: number
  totalCourses: number
  completionRate: number
  averageGrade: number
}

interface StudentPerformance {
  studentId: string
  studentName: string
  totalCourses: number
  completedCourses: number
  activeCourses: number
  completionRate: number
  averageGrade: number
}

interface TimeSeriesData {
  period: string
  enrollments: number
  completions: number
  averageGrade: number
}

interface PerformanceReportData {
  summary: PerformanceSummary
  gradeDistribution: GradeDistribution[]
  coursePerformance: CoursePerformance[]
  teacherPerformance: TeacherPerformance[]
  studentPerformance: StudentPerformance[]
  timeSeriesData: TimeSeriesData[]
  filters: any
  generatedAt: string
}

// Color schemes for charts
const GRADE_COLORS = {
  'A': '#22c55e', // green
  'B': '#3b82f6', // blue
  'C': '#f59e0b', // amber
  'D': '#f97316', // orange
  'F': '#ef4444', // red
}

const CHART_COLORS = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6',
  '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'
]

export default function PerformanceReportsPage() {
  const { t } = useTranslation(['common', 'reports'])
  const { language: locale, dir: direction } = useI18n()
  
  // State management
  const [reportData, setReportData] = useState<PerformanceReportData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    courseId: '',
    teacherId: '',
    studentId: '',
    gradeFilter: 'ALL',
    statusFilter: 'ALL',
    period: 'month',
    year: new Date().getFullYear().toString(),
  })

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const generateReport = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('format', 'json')
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'ALL' && value !== '') {
          params.append(key, value)
        }
      })

      const response = await fetch(`/api/reports/performance?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('Failed to generate performance report')
      }

      const data = await response.json()
      setReportData(data)
      toast.success(t('reports:generated'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      toast.error(t('reports:generateFailed'))
    } finally {
      setIsLoading(false)
    }
  }, [filters, t])

  const exportReport = async (format: 'csv' | 'pdf') => {
    try {
      const params = new URLSearchParams()
      params.append('format', format)
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'ALL' && value !== '') {
          params.append(key, value)
        }
      })

      const response = await fetch(`/api/reports/performance?${params.toString()}`)
      
      if (format === 'csv') {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = url
        a.download = `performance-report-${new Date().toISOString().split('T')[0]}.csv`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else if (format === 'pdf') {
        const result = await response.json()
        toast.info(result.message || 'PDF export will be available soon')
      }

      toast.success(t('reports:exported'))
    } catch (err) {
      toast.error(t('reports:exportFailed'))
    }
  }

  // Load data on component mount
  useEffect(() => {
    generateReport()
  }, [generateReport])

  const getGradeColor = (grade: string) => {
    return GRADE_COLORS[grade as keyof typeof GRADE_COLORS] || '#6b7280'
  }

  const formatGradePoint = (point: number) => {
    return point.toFixed(2)
  }

  if (error) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200">{error}</p>
          <Button onClick={generateReport} className="mt-2">
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('common:retry')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6" dir={direction}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('reports:performanceReports')}</h1>
          <p className="text-muted-foreground">
            {t('reports:performanceReportsDescription')}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            onClick={generateReport} 
            disabled={isLoading}
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {t('common:refresh')}
          </Button>
          
          <Select onValueChange={(format) => exportReport(format as 'csv' | 'pdf')}>
            <SelectTrigger className="w-32">
              <Download className="h-4 w-4 mr-2" />
              <SelectValue placeholder={t('reports:export')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="csv">CSV</SelectItem>
              <SelectItem value="pdf">PDF</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            {t('reports:filters')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">{t('reports:startDate')}</Label>
              <Input
                id="startDate"
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="endDate">{t('reports:endDate')}</Label>
              <Input
                id="endDate"
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="period">{t('reports:period')}</Label>
              <Select
                value={filters.period}
                onValueChange={(value) => handleFilterChange('period', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">{t('reports:weekly')}</SelectItem>
                  <SelectItem value="month">{t('reports:monthly')}</SelectItem>
                  <SelectItem value="quarter">{t('reports:quarterly')}</SelectItem>
                  <SelectItem value="year">{t('reports:yearly')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="gradeFilter">{t('reports:gradeFilter')}</Label>
              <Select
                value={filters.gradeFilter}
                onValueChange={(value) => handleFilterChange('gradeFilter', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t('reports:all')}</SelectItem>
                  <SelectItem value="A">{t('reports:gradeA')}</SelectItem>
                  <SelectItem value="B">{t('reports:gradeB')}</SelectItem>
                  <SelectItem value="C">{t('reports:gradeC')}</SelectItem>
                  <SelectItem value="D">{t('reports:gradeD')}</SelectItem>
                  <SelectItem value="F">{t('reports:gradeF')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="statusFilter">{t('reports:statusFilter')}</Label>
              <Select
                value={filters.statusFilter}
                onValueChange={(value) => handleFilterChange('statusFilter', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t('reports:all')}</SelectItem>
                  <SelectItem value="ACTIVE">{t('reports:active')}</SelectItem>
                  <SelectItem value="COMPLETED">{t('reports:completed')}</SelectItem>
                  <SelectItem value="SUSPENDED">{t('reports:suspended')}</SelectItem>
                  <SelectItem value="WITHDRAWN">{t('reports:withdrawn')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="mt-4">
            <Button onClick={generateReport} disabled={isLoading}>
              <BarChart3 className="h-4 w-4 mr-2" />
              {isLoading ? t('reports:generating') : t('reports:generateReport')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Report Content */}
      {reportData && !isLoading && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('reports:totalEnrollments')}</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatNumber(reportData.summary.totalEnrollments)}</div>
                <p className="text-xs text-muted-foreground">
                  {t('reports:activeEnrollments')}: {formatNumber(reportData.summary.activeEnrollments)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('reports:completionRate')}</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{reportData.summary.completionRate.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground">
                  {formatNumber(reportData.summary.completedEnrollments)} {t('reports:completed')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('reports:totalStudents')}</CardTitle>
                <GraduationCap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatNumber(reportData.summary.totalStudents)}</div>
                <p className="text-xs text-muted-foreground">
                  {formatNumber(reportData.summary.totalCourses)} {t('reports:courses')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('reports:totalTeachers')}</CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatNumber(reportData.summary.totalTeachers)}</div>
                <p className="text-xs text-muted-foreground">
                  {t('reports:activeTeachers')}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts and Tables */}
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <PieChartIcon className="h-4 w-4" />
                {t('reports:overview')}
              </TabsTrigger>
              <TabsTrigger value="courses" className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                {t('reports:courses')}
              </TabsTrigger>
              <TabsTrigger value="teachers" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                {t('reports:teachers')}
              </TabsTrigger>
              <TabsTrigger value="students" className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                {t('reports:students')}
              </TabsTrigger>
              <TabsTrigger value="trends" className="flex items-center gap-2">
                <LineChartIcon className="h-4 w-4" />
                {t('reports:trends')}
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Grade Distribution Pie Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>{t('reports:gradeDistribution')}</CardTitle>
                    <CardDescription>{t('reports:gradeDistributionDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={reportData.gradeDistribution}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="count"
                          label={(entry: any) => `${entry.grade}: ${entry.percentage.toFixed(1)}%`}
                        >
                          {reportData.gradeDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={getGradeColor(entry.grade)} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [formatNumber(value as number), t('reports:students')]} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Completion Rate by Status */}
                <Card>
                  <CardHeader>
                    <CardTitle>{t('reports:enrollmentStatus')}</CardTitle>
                    <CardDescription>{t('reports:enrollmentStatusDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span>{t('reports:completed')}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-secondary h-2 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-green-500 transition-all duration-300"
                              style={{ width: `${reportData.summary.completionRate}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">
                            {reportData.summary.completionRate.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span>{t('reports:active')}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-secondary h-2 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500 transition-all duration-300"
                              style={{ 
                                width: `${(reportData.summary.activeEnrollments / reportData.summary.totalEnrollments) * 100}%` 
                              }}
                            />
                          </div>
                          <span className="text-sm font-medium">
                            {((reportData.summary.activeEnrollments / reportData.summary.totalEnrollments) * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Courses Tab */}
            <TabsContent value="courses" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{t('reports:coursePerformance')}</CardTitle>
                  <CardDescription>{t('reports:coursePerformanceDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={reportData.coursePerformance.slice(0, 10)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="courseName" 
                        angle={-45}
                        textAnchor="end"
                        height={100}
                        interval={0}
                      />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="completionRate" fill="#3b82f6" name={t('reports:completionRate')} />
                      <Bar dataKey="averageGrade" fill="#22c55e" name={t('reports:averageGrade')} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Course Performance Table */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('reports:detailedCourseMetrics')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-2">{t('reports:course')}</th>
                          <th className="text-right p-2">{t('reports:totalStudents')}</th>
                          <th className="text-right p-2">{t('reports:completed')}</th>
                          <th className="text-right p-2">{t('reports:completionRate')}</th>
                          <th className="text-right p-2">{t('reports:averageGrade')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.coursePerformance.map((course) => (
                          <tr key={course.courseId} className="border-b">
                            <td className="p-2 font-medium">{course.courseName}</td>
                            <td className="text-right p-2">{formatNumber(course.totalStudents)}</td>
                            <td className="text-right p-2">{formatNumber(course.completedStudents)}</td>
                            <td className="text-right p-2">{course.completionRate.toFixed(1)}%</td>
                            <td className="text-right p-2">
                              <Badge variant="secondary">
                                {formatGradePoint(course.averageGrade)}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Teachers Tab */}
            <TabsContent value="teachers" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{t('reports:teacherPerformance')}</CardTitle>
                  <CardDescription>{t('reports:teacherPerformanceDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={reportData.teacherPerformance.slice(0, 10)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="teacherName" 
                        angle={-45}
                        textAnchor="end"
                        height={100}
                        interval={0}
                      />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="completionRate" fill="#8b5cf6" name={t('reports:completionRate')} />
                      <Bar dataKey="averageGrade" fill="#f59e0b" name={t('reports:averageGrade')} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Teacher Performance Table */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('reports:detailedTeacherMetrics')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-2">{t('reports:teacher')}</th>
                          <th className="text-right p-2">{t('reports:totalStudents')}</th>
                          <th className="text-right p-2">{t('reports:courses')}</th>
                          <th className="text-right p-2">{t('reports:completionRate')}</th>
                          <th className="text-right p-2">{t('reports:averageGrade')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.teacherPerformance.map((teacher) => (
                          <tr key={teacher.teacherId} className="border-b">
                            <td className="p-2 font-medium">{teacher.teacherName}</td>
                            <td className="text-right p-2">{formatNumber(teacher.totalStudents)}</td>
                            <td className="text-right p-2">{formatNumber(teacher.totalCourses)}</td>
                            <td className="text-right p-2">{teacher.completionRate.toFixed(1)}%</td>
                            <td className="text-right p-2">
                              <Badge variant="secondary">
                                {formatGradePoint(teacher.averageGrade)}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Students Tab */}
            <TabsContent value="students" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{t('reports:topStudents')}</CardTitle>
                  <CardDescription>{t('reports:topStudentsDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-2">{t('reports:student')}</th>
                          <th className="text-right p-2">{t('reports:totalCourses')}</th>
                          <th className="text-right p-2">{t('reports:completed')}</th>
                          <th className="text-right p-2">{t('reports:active')}</th>
                          <th className="text-right p-2">{t('reports:completionRate')}</th>
                          <th className="text-right p-2">{t('reports:averageGrade')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.studentPerformance
                          .sort((a, b) => b.averageGrade - a.averageGrade)
                          .slice(0, 20)
                          .map((student) => (
                          <tr key={student.studentId} className="border-b">
                            <td className="p-2 font-medium">{student.studentName}</td>
                            <td className="text-right p-2">{formatNumber(student.totalCourses)}</td>
                            <td className="text-right p-2">{formatNumber(student.completedCourses)}</td>
                            <td className="text-right p-2">{formatNumber(student.activeCourses)}</td>
                            <td className="text-right p-2">{student.completionRate.toFixed(1)}%</td>
                            <td className="text-right p-2">
                              <Badge 
                                variant={student.averageGrade >= 3.5 ? "default" : 
                                        student.averageGrade >= 2.5 ? "secondary" : "destructive"}
                              >
                                {formatGradePoint(student.averageGrade)}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Trends Tab */}
            <TabsContent value="trends" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{t('reports:performanceTrends')}</CardTitle>
                  <CardDescription>{t('reports:performanceTrendsDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={reportData.timeSeriesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="period" />
                      <YAxis yAxisId="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="enrollments" fill="#3b82f6" name={t('reports:enrollments')} />
                      <Bar yAxisId="left" dataKey="completions" fill="#22c55e" name={t('reports:completions')} />
                      <Line 
                        yAxisId="right" 
                        type="monotone" 
                        dataKey="averageGrade" 
                        stroke="#f59e0b" 
                        strokeWidth={2}
                        name={t('reports:averageGrade')}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Generation Info */}
          <div className="text-sm text-muted-foreground text-center">
            {t('reports:generatedAt')}: {formatDateTime(reportData.generatedAt)}
          </div>
        </div>
      )}
    </div>
  )
}