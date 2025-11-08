'use client'

import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner } from '@/components/ui/loading'
import { 
  Users, 
  GraduationCap, 
  DollarSign,
  TrendingUp,
  TrendingDown,
  Filter,
  AlertTriangle,
  BarChart3
} from 'lucide-react'
import { toast } from 'sonner'

interface StudentData {
  id: string
  name: string
  email: string
  phone: string
  dateOfBirth: string
  feesStatus: 'PAID' | 'PENDING' | 'OVERDUE' | 'PARTIAL'
  isActive: boolean
  createdAt: string
  enrollments: any[]
}

interface StudentReport {
  summary: {
    totalStudents: number
    activeStudents: number
    inactiveStudents: number
    feesStatusDistribution: Record<string, number>
  }
  data: StudentData[]
  generatedAt: string
}

export default function StudentsReportPage() {
  const { t } = useTranslation(['reports', 'students', 'common'])
  const [reportData, setReportData] = useState<StudentReport | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [filters, setFilters] = useState({
    search: '',
    feesStatus: '',
    isActive: '',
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
        if (value) {
          params.append(key, value)
        }
      })

      const response = await fetch(`/api/reports/students?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('Failed to generate report')
      }

      const data = await response.json()
      setReportData(data)
      toast.success(t('reports:generated'))
    } catch {
      setError('Failed to generate report')
      toast.error(t('reports:generateFailed'))
    } finally {
      setIsLoading(false)
    }
  }, [filters, t])

  const calculateAge = (dateOfBirth: string) => {
    const today = new Date()
    const birthDate = new Date(dateOfBirth)
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    
    return age
  }

  const getFeesStatusBadge = (status: string) => {
    const colors = {
      PAID: 'bg-green-100 text-green-800',
      PENDING: 'bg-yellow-100 text-yellow-800',
      OVERDUE: 'bg-red-100 text-red-800',
      PARTIAL: 'bg-blue-100 text-blue-800',
    }
    
    return (
      <Badge className={colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800'}>
        {status}
      </Badge>
    )
  }

  useEffect(() => {
    generateReport()
  }, [generateReport])

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{t('students:reports.title')}</h1>
          <p className="text-muted-foreground">{t('students:reports.description')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                {t('reports:filters')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="search">{t('students:reports.filters.search')}</Label>
                <Input
                  id="search"
                  placeholder={t('students:reports.filters.searchPlaceholder')}
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                />
              </div>

              <div>
                <Label>{t('students:reports.filters.feesStatus')}</Label>
                <Select value={filters.feesStatus || 'ALL'} onValueChange={(value) => handleFilterChange('feesStatus', value === 'ALL' ? '' : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('students:reports.filters.selectFeesStatus')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{t('common:all')}</SelectItem>
                    <SelectItem value="PAID">{t('students:paid')}</SelectItem>
                    <SelectItem value="PENDING">{t('students:pending')}</SelectItem>
                    <SelectItem value="OVERDUE">{t('students:overdue')}</SelectItem>
                    <SelectItem value="PARTIAL">{t('students:partial')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={generateReport} disabled={isLoading} className="w-full">
                {isLoading && <LoadingSpinner size="sm" className="mr-2" />}
                <BarChart3 className="h-4 w-4 mr-2" />
                {t('reports:generate')}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <div className="text-center">
                  <LoadingSpinner size="lg" className="mb-4" />
                  <p>{t('students:reports.generating')}</p>
                </div>
              </CardContent>
            </Card>
          ) : error ? (
            <Card>
              <CardContent className="text-center py-12">
                <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-red-500" />
                <p className="text-lg font-medium">{t('reports:error')}</p>
                <p className="text-sm mt-2">{error}</p>
              </CardContent>
            </Card>
          ) : reportData ? (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('students:reports.metrics.totalStudents')}
                        </p>
                        <div className="text-2xl font-bold">{reportData.summary.totalStudents}</div>
                      </div>
                      <Users className="h-8 w-8 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('students:reports.metrics.activeStudents')}
                        </p>
                        <div className="text-2xl font-bold text-green-600">{reportData.summary.activeStudents}</div>
                      </div>
                      <TrendingUp className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('students:reports.metrics.inactiveStudents')}
                        </p>
                        <div className="text-2xl font-bold text-red-600">{reportData.summary.inactiveStudents}</div>
                      </div>
                      <TrendingDown className="h-8 w-8 text-red-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('students:reports.metrics.paidFees')}
                        </p>
                        <div className="text-2xl font-bold text-green-600">
                          {reportData.summary.feesStatusDistribution.paid || 0}
                        </div>
                      </div>
                      <DollarSign className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Detailed Table */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('students:reports.detailedView')}</CardTitle>
                  <CardDescription>
                    {t('reports:totalRecords')}: {reportData.data.length}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border rounded-lg overflow-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-3 text-sm font-medium">{t('students:reportFields.name')}</th>
                          <th className="text-left p-3 text-sm font-medium">{t('students:reportFields.email')}</th>
                          <th className="text-left p-3 text-sm font-medium">{t('students:reportFields.phone')}</th>
                          <th className="text-left p-3 text-sm font-medium">{t('students:reportFields.age')}</th>
                          <th className="text-left p-3 text-sm font-medium">{t('students:reportFields.feesStatus')}</th>
                          <th className="text-left p-3 text-sm font-medium">{t('students:reportFields.status')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.data.slice(0, 50).map((student) => (
                          <tr key={student.id} className="border-t hover:bg-muted/25">
                            <td className="p-3 text-sm font-medium">{student.name}</td>
                            <td className="p-3 text-sm">{student.email}</td>
                            <td className="p-3 text-sm">{student.phone || '-'}</td>
                            <td className="p-3 text-sm">{calculateAge(student.dateOfBirth)}</td>
                            <td className="p-3 text-sm">{getFeesStatusBadge(student.feesStatus)}</td>
                            <td className="p-3 text-sm">
                              <Badge className={student.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                                {student.isActive ? t('students:statuses.active') : t('students:statuses.inactive')}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <GraduationCap className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">{t('students:reports.noData')}</h3>
                <p className="text-muted-foreground mb-4">{t('students:reports.clickGenerate')}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
