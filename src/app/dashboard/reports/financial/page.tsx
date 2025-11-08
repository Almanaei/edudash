'use client'

import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LoadingSpinner } from '@/components/ui/loading'
import { 
  DollarSign, 
  TrendingUp,
  TrendingDown,
  CreditCard,
  AlertCircle,
  Users,
  PieChart,
  BarChart3,
  Download,
  Filter,
  RefreshCw,
  Calendar,
  FileText,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  ArrowUpDown
} from 'lucide-react'
import { 
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart as RechartsPieChart,
  Cell,
  Pie,
  BarChart as RechartsBarChart,
  Bar,
  LineChart,
  Line
} from 'recharts'
import { toast } from 'sonner'
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils'
import { useI18n } from '@/lib/hooks/useI18n'

interface FinancialReportSummary {
  totalRevenue: number
  pendingAmount: number
  failedAmount: number
  refundedAmount: number
  totalExpectedRevenue: number
  collectionRate: number
  totalPayments: number
  completedPayments: number
  totalStudents: number
  totalEnrollments: number
  averageRevenuePerStudent: number
  averageRevenuePerEnrollment: number
  totalOutstandingAmount: number
  studentsWithOutstandingFees: number
  period: string
  year: number
  startDate: string
  endDate: string
}

interface PaymentStatusItem {
  status: string
  count: number
  amount: number
  percentage: number
}

interface MonthlyRevenueItem {
  month: number
  monthName: string
  monthNameAr: string
  revenue: number
  paymentCount: number
  enrollmentCount: number
  expectedRevenue: number
}

interface CourseRevenueItem {
  id: string
  name: string
  nameAr: string
  fees: number
  enrollments: number
  expectedRevenue: number
  actualRevenue: number
  collectionRate: number
}

interface OutstandingAmountItem {
  studentId: string
  studentName: string
  feesStatus: string
  totalExpected: number
  totalPaid: number
  outstanding: number
  daysOverdue: number
}

interface FinancialReport {
  type: string
  summary: FinancialReportSummary
  paymentStatusSummary: PaymentStatusItem[]
  feeStatusDistribution: Record<string, number>
  monthlyRevenue: MonthlyRevenueItem[]
  courseRevenue: CourseRevenueItem[]
  outstandingAmounts: OutstandingAmountItem[]
  paymentsData: any[]
  enrollmentsData: any[]
  generatedAt: string
  filters: any
}

export default function FinancialReportPage() {
  const { t } = useTranslation(['reports', 'financial', 'common'])
  const { isRTL } = useI18n()
  
  const [reportData, setReportData] = useState<FinancialReport | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [filters, setFilters] = useState({
    startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    courseId: '',
    studentId: '',
    paymentStatus: 'ALL',
    feesStatus: 'ALL',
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
        if (value && value !== 'ALL') {
          params.append(key, value)
        }
      })

      const response = await fetch(`/api/reports/financial?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('Failed to generate financial report')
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
        if (value && value !== 'ALL') {
          params.append(key, value)
        }
      })

      const response = await fetch(`/api/reports/financial?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('Failed to export report')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `financial_report_${new Date().toISOString().split('T')[0]}.${format}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      toast.success(t('reports:exported'))
    } catch (err) {
      toast.error(t('reports:exportFailed'))
    }
  }

  const getStatusBadge = (status: string) => {
    const colors = {
      COMPLETED: 'bg-green-100 text-green-800',
      PENDING: 'bg-yellow-100 text-yellow-800',
      FAILED: 'bg-red-100 text-red-800',
      REFUNDED: 'bg-blue-100 text-blue-800',
      PAID: 'bg-green-100 text-green-800',
      OVERDUE: 'bg-red-100 text-red-800',
      PARTIAL: 'bg-orange-100 text-orange-800',
    }
    
    return (
      <Badge className={colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800'}>
        {status}
      </Badge>
    )
  }

  const calculateTrend = (currentValue: number, previousValue: number) => {
    if (previousValue === 0) return { percentage: 100, isPositive: true }
    const percentage = ((currentValue - previousValue) / previousValue) * 100
    return { percentage: Math.abs(percentage), isPositive: percentage >= 0 }
  }

  useEffect(() => {
    generateReport()
  }, [])

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t('reports:financial.title')}</h1>
          <p className="text-muted-foreground">{t('reports:financial.description')}</p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={generateReport} disabled={isLoading} variant="outline" size="sm">
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {t('common:refresh')}
          </Button>
          
          {reportData && (
            <>
              <Button onClick={() => exportReport('csv')} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                CSV
              </Button>
              <Button onClick={() => exportReport('pdf')} variant="outline" size="sm">
                <FileText className="h-4 w-4 mr-2" />
                PDF
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                {t('reports:filters')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <Label htmlFor="startDate">{t('reports:startDate')}</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="endDate">{t('reports:endDate')}</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="year">{t('reports:year')}</Label>
                  <Select value={filters.year} onValueChange={(value) => handleFilterChange('year', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 5 }, (_, i) => {
                        const year = new Date().getFullYear() - i
                        return (
                          <SelectItem key={year} value={year.toString()}>
                            {year}
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="paymentStatus">{t('reports:financial.paymentStatus')}</Label>
                  <Select value={filters.paymentStatus} onValueChange={(value) => handleFilterChange('paymentStatus', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('reports:all')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">{t('reports:all')}</SelectItem>
                      <SelectItem value="COMPLETED">{t('financial:status.completed')}</SelectItem>
                      <SelectItem value="PENDING">{t('financial:status.pending')}</SelectItem>
                      <SelectItem value="FAILED">{t('financial:status.failed')}</SelectItem>
                      <SelectItem value="REFUNDED">{t('financial:status.refunded')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="feesStatus">{t('reports:financial.feesStatus')}</Label>
                  <Select value={filters.feesStatus} onValueChange={(value) => handleFilterChange('feesStatus', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('reports:all')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">{t('reports:all')}</SelectItem>
                      <SelectItem value="PAID">{t('financial:fees.paid')}</SelectItem>
                      <SelectItem value="PENDING">{t('financial:fees.pending')}</SelectItem>
                      <SelectItem value="OVERDUE">{t('financial:fees.overdue')}</SelectItem>
                      <SelectItem value="PARTIAL">{t('financial:fees.partial')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={generateReport} disabled={isLoading} className="w-full">
                {isLoading && <LoadingSpinner size="sm" className="mr-2" />}
                <BarChart3 className="h-4 w-4 mr-2" />
                {t('reports:generate')}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Report Content */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <Card>
              <CardContent className="text-center py-12">
                <LoadingSpinner size="lg" className="mb-4" />
                <p>{t('reports:generating')}</p>
              </CardContent>
            </Card>
          ) : error ? (
            <Card>
              <CardContent className="text-center py-12">
                <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
                <p className="text-lg font-medium">{t('reports:error')}</p>
                <p className="text-sm mt-2">{error}</p>
              </CardContent>
            </Card>
          ) : reportData ? (
            <div className="space-y-6">
              {/* Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('financial:totalRevenue')}
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                          {formatCurrency(reportData.summary.totalRevenue)}
                        </p>
                        <div className="flex items-center text-xs text-muted-foreground mt-1">
                          <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
                          {reportData.summary.collectionRate.toFixed(1)}% {t('financial:collectionRate')}
                        </div>
                      </div>
                      <DollarSign className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('financial:pendingAmount')}
                        </p>
                        <p className="text-2xl font-bold text-yellow-600">
                          {formatCurrency(reportData.summary.pendingAmount)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {reportData.paymentStatusSummary.find(p => p.status === 'PENDING')?.count || 0} {t('financial:payments')}
                        </p>
                      </div>
                      <Clock className="h-8 w-8 text-yellow-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('financial:outstandingAmount')}
                        </p>
                        <p className="text-2xl font-bold text-red-600">
                          {formatCurrency(reportData.summary.totalOutstandingAmount)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {reportData.summary.studentsWithOutstandingFees} {t('financial:students')}
                        </p>
                      </div>
                      <AlertCircle className="h-8 w-8 text-red-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {t('financial:avgRevenuePerStudent')}
                        </p>
                        <p className="text-2xl font-bold">
                          {formatCurrency(reportData.summary.averageRevenuePerStudent)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {reportData.summary.totalStudents} {t('financial:totalStudents')}
                        </p>
                      </div>
                      <Users className="h-8 w-8 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Detailed Analysis Tabs */}
              <Tabs defaultValue="overview" className="space-y-4">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="overview">{t('reports:overview')}</TabsTrigger>
                  <TabsTrigger value="trends">{t('reports:financial.trends')}</TabsTrigger>
                  <TabsTrigger value="courses">{t('reports:financial.courses')}</TabsTrigger>
                  <TabsTrigger value="outstanding">{t('reports:financial.outstanding')}</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Payment Status Distribution */}
                    <Card>
                      <CardHeader>
                        <CardTitle>{t('reports:financial.paymentStatusDistribution')}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <RechartsPieChart>
                              <Pie
                                data={reportData.paymentStatusSummary}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={(entry: any) => `${entry.status} ${entry.percentage.toFixed(1)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="count"
                              >
                                {reportData.paymentStatusSummary.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(value, name) => [formatNumber(value as number), name]} />
                            </RechartsPieChart>
                          </ResponsiveContainer>
                        </div>
                        
                        <div className="mt-4 space-y-2">
                          {reportData.paymentStatusSummary.map((item, index) => (
                            <div key={item.status} className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <div 
                                  className="w-3 h-3 rounded-full" 
                                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                />
                                <span>{item.status}</span>
                              </div>
                              <div className="flex gap-4 font-medium">
                                <span>{item.count}</span>
                                <span>{formatCurrency(item.amount)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Fee Status Distribution */}
                    <Card>
                      <CardHeader>
                        <CardTitle>{t('reports:financial.feeStatusDistribution')}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {Object.entries(reportData.feeStatusDistribution).map(([status, count]) => (
                            <div key={status} className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                {getStatusBadge(status)}
                                <span className="text-sm">{status}</span>
                              </div>
                              <span className="font-medium">{formatNumber(count)}</span>
                            </div>
                          ))}
                        </div>
                        
                        <div className="mt-6 pt-4 border-t">
                          <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">{t('financial:totalStudents')}</span>
                            <span className="font-medium">
                              {formatNumber(Object.values(reportData.feeStatusDistribution).reduce((a, b) => a + b, 0))}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="trends" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>{t('reports:financial.monthlyRevenueTrends')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={reportData.monthlyRevenue}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey={isRTL ? "monthNameAr" : "monthName"} 
                              fontSize={12}
                              tickLine={false}
                              axisLine={false}
                            />
                            <YAxis 
                              fontSize={12}
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={(value) => formatCurrency(value)}
                            />
                            <Tooltip 
                              labelFormatter={(value) => value}
                              formatter={(value: number, name: string) => [
                                name === 'revenue' ? formatCurrency(value) : formatNumber(value),
                                name === 'revenue' ? t('financial:revenue') : 
                                name === 'expectedRevenue' ? t('financial:expectedRevenue') :
                                name === 'paymentCount' ? t('financial:payments') :
                                t('financial:enrollments')
                              ]}
                            />
                            <Area 
                              type="monotone" 
                              dataKey="revenue" 
                              stroke="#2563eb" 
                              fill="#3b82f6"
                              fillOpacity={0.3}
                            />
                            <Area 
                              type="monotone" 
                              dataKey="expectedRevenue" 
                              stroke="#10b981" 
                              fill="#34d399"
                              fillOpacity={0.2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>{t('reports:financial.monthlyPayments')}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <RechartsBarChart data={reportData.monthlyRevenue}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey={isRTL ? "monthNameAr" : "monthName"} 
                                fontSize={12}
                              />
                              <YAxis fontSize={12} />
                              <Tooltip />
                              <Bar dataKey="paymentCount" fill="#8884d8" />
                            </RechartsBarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>{t('reports:financial.monthlyEnrollments')}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={reportData.monthlyRevenue}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey={isRTL ? "monthNameAr" : "monthName"} 
                                fontSize={12}
                              />
                              <YAxis fontSize={12} />
                              <Tooltip />
                              <Line 
                                type="monotone" 
                                dataKey="enrollmentCount" 
                                stroke="#10b981" 
                                strokeWidth={2}
                                dot={{ fill: '#10b981' }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="courses" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>{t('reports:financial.courseRevenueAnalysis')}</CardTitle>
                      <CardDescription>
                        {t('reports:financial.courseRevenueDescription')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left p-3 font-medium">{t('common:course')}</th>
                              <th className="text-right p-3 font-medium">{t('financial:enrollments')}</th>
                              <th className="text-right p-3 font-medium">{t('financial:expectedRevenue')}</th>
                              <th className="text-right p-3 font-medium">{t('financial:actualRevenue')}</th>
                              <th className="text-center p-3 font-medium">{t('financial:collectionRate')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reportData.courseRevenue.slice(0, 20).map((course) => (
                              <tr key={course.id} className="border-b hover:bg-muted/50">
                                <td className="p-3">
                                  <div>
                                    <div className="font-medium">
                                      {isRTL ? course.nameAr : course.name}
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                      {formatCurrency(course.fees)} / {t('common:student')}
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3 text-right font-medium">{formatNumber(course.enrollments)}</td>
                                <td className="p-3 text-right">{formatCurrency(course.expectedRevenue)}</td>
                                <td className="p-3 text-right">{formatCurrency(course.actualRevenue)}</td>
                                <td className="p-3 text-center">
                                  <Badge 
                                    className={
                                      course.collectionRate >= 80 ? 'bg-green-100 text-green-800' :
                                      course.collectionRate >= 60 ? 'bg-yellow-100 text-yellow-800' :
                                      'bg-red-100 text-red-800'
                                    }
                                  >
                                    {course.collectionRate.toFixed(1)}%
                                  </Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        
                        {reportData.courseRevenue.length > 20 && (
                          <div className="text-center py-4 text-sm text-muted-foreground">
                            {t('reports:showingFirst')} 20 {t('reports:of')} {reportData.courseRevenue.length} {t('common:courses')}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="outstanding" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-red-500" />
                        {t('reports:financial.outstandingAmounts')}
                      </CardTitle>
                      <CardDescription>
                        {t('reports:financial.outstandingDescription')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {reportData.outstandingAmounts.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b">
                                <th className="text-left p-3 font-medium">{t('common:student')}</th>
                                <th className="text-center p-3 font-medium">{t('financial:feesStatus')}</th>
                                <th className="text-right p-3 font-medium">{t('financial:totalExpected')}</th>
                                <th className="text-right p-3 font-medium">{t('financial:totalPaid')}</th>
                                <th className="text-right p-3 font-medium">{t('financial:outstanding')}</th>
                                <th className="text-center p-3 font-medium">{t('financial:daysOverdue')}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {reportData.outstandingAmounts.slice(0, 50).map((item) => (
                                <tr key={item.studentId} className="border-b hover:bg-muted/50">
                                  <td className="p-3 font-medium">{item.studentName}</td>
                                  <td className="p-3 text-center">{getStatusBadge(item.feesStatus)}</td>
                                  <td className="p-3 text-right">{formatCurrency(item.totalExpected)}</td>
                                  <td className="p-3 text-right text-green-600">{formatCurrency(item.totalPaid)}</td>
                                  <td className="p-3 text-right text-red-600 font-medium">{formatCurrency(item.outstanding)}</td>
                                  <td className="p-3 text-center">
                                    {item.daysOverdue > 0 ? (
                                      <Badge className="bg-red-100 text-red-800">
                                        {item.daysOverdue} {t('common:days')}
                                      </Badge>
                                    ) : (
                                      <span className="text-muted-foreground">-</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          {reportData.outstandingAmounts.length > 50 && (
                            <div className="text-center py-4 text-sm text-muted-foreground">
                              {t('reports:showingFirst')} 50 {t('reports:of')} {reportData.outstandingAmounts.length} {t('financial:studentsWithOutstanding')}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                          <p className="text-lg font-medium text-green-600">{t('reports:financial.noOutstanding')}</p>
                          <p className="text-muted-foreground">{t('reports:financial.allFeesCollected')}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>

              {/* Report Metadata */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex justify-between items-center text-sm text-muted-foreground">
                    <span>
                      {t('reports:generatedAt')}: {formatDate(reportData.generatedAt, 'PPpp')}
                    </span>
                    <span>
                      {t('reports:period')}: {formatDate(reportData.summary.startDate)} - {formatDate(reportData.summary.endDate)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <BarChart3 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">{t('reports:noReportGenerated')}</h3>
                <p className="text-muted-foreground mb-4">{t('reports:selectFiltersAndGenerate')}</p>
                <Button onClick={generateReport}>
                  <BarChart3 className="h-4 w-4 mr-2" />
                  {t('reports:generateReport')}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}