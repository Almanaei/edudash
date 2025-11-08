'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Users, 
  CreditCard, 
  AlertCircle,
  Calendar,
  RefreshCw,
  Download,
  FileText,
  Filter
} from 'lucide-react'
import { useFinancialAnalytics } from '@/lib/hooks/useFinancialAnalytics'
import { useI18n } from '@/lib/hooks/useI18n'

export default function FinancialPage() {
  const { t, i18n } = useTranslation('financial')
  const { isRTL } = useI18n()
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedPeriod] = useState('month')
  
  const { 
    data, 
    isLoading, 
    error, 
    refreshData,
    formatCurrency,
    revenueGrowth,
    enrollmentGrowth,
  } = useFinancialAnalytics({ 
    period: selectedPeriod, 
    year: selectedYear 
  })

  // Helper function to format numbers
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat(i18n.language === 'ar' ? 'ar-SA' : 'en-US').format(num)
  }

  // Export functions
  const exportToCSV = (data: any[], filename: string) => {
    if (!data.length) return

    const headers = Object.keys(data[0]).join(',')
    const csvContent = [
      headers,
      ...data.map(row => Object.values(row).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  const exportRevenueData = () => {
    if (!data) return
    const exportData = data.monthlyRevenue.map(item => ({
      Month: isRTL ? item.monthNameAr : item.monthName,
      Revenue: item.revenue,
      Enrollments: item.enrollments,
      Year: selectedYear
    }))
    exportToCSV(exportData, 'monthly-revenue')
  }

  const exportPaymentData = () => {
    if (!data) return
    const exportData = data.paymentStatusData.map(item => ({
      Status: item.status,
      Amount: item.amount,
      Count: item.count
    }))
    exportToCSV(exportData, 'payment-distribution')
  }

  const exportCourseData = () => {
    if (!data) return
    const exportData = data.courseRevenue.map(course => ({
      Course: isRTL ? course.nameAr : course.name,
      Fee: course.fee,
      Enrollments: course.enrollments,
      'Total Revenue': course.totalRevenue
    }))
    exportToCSV(exportData, 'course-revenue')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {t('loading')}
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center text-red-600 dark:text-red-400">
        <AlertCircle className="h-8 w-8 mx-auto mb-2" />
        <p>{t('error')}: {error}</p>
        <Button onClick={refreshData} className="mt-2">
          {t('retry')}
        </Button>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center text-gray-600 dark:text-gray-400">
        <p>{t('noData')}</p>
      </div>
    )
  }

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', '#ff8c00', '#8884d8', '#82ca9d']

  const getGrowthIcon = (growth: number) => {
    return growth >= 0 ? (
      <TrendingUp className="h-4 w-4 text-green-600" />
    ) : (
      <TrendingDown className="h-4 w-4 text-red-600" />
    )
  }

  const getGrowthColor = (growth: number) => {
    return growth >= 0 ? 'text-green-600' : 'text-red-600'
  }

  return (
    <div className="space-y-6">
      {/* Header with Export Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('title')}
          </h1>
          <p className="text-muted-foreground">
            {t('subtitle')}
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Export Buttons */}
          <div className="flex gap-2 mb-2 sm:mb-0">
            <Button
              variant="outline"
              size="sm"
              onClick={exportRevenueData}
              disabled={!data}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              {t('exportRevenue')}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={exportPaymentData}
              disabled={!data}
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              {t('exportPayments')}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={exportCourseData}
              disabled={!data}
              className="flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              {t('exportCourses')}
            </Button>
          </div>
          
          {/* Filter Controls */}
          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-32">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 5 }, (_, i) => {
                const year = new Date().getFullYear() - i
                return (
                  <SelectItem key={year} value={year.toString()}>
                    {formatNumber(year)}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
          
          <Button onClick={refreshData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('refresh')}
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('totalRevenue')}
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(data.overview.totalRevenue)}
            </div>
            <div className={`flex items-center text-xs ${getGrowthColor(revenueGrowth)}`}>
              {getGrowthIcon(revenueGrowth)}
              <span className="ml-1">
                {revenueGrowth >= 0 ? '+' : ''}{revenueGrowth.toFixed(1)}% {t('fromLastMonth')}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('totalPayments')}
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(data.paymentStatusData.reduce((sum, p) => sum + p.count, 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              {t('paymentsThisMonth')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('enrollments')}
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(data.overview.totalEnrollments)}
            </div>
            <div className={`flex items-center text-xs ${getGrowthColor(enrollmentGrowth)}`}>
              {getGrowthIcon(enrollmentGrowth)}
              <span className="ml-1">
                {enrollmentGrowth >= 0 ? '+' : ''}{enrollmentGrowth.toFixed(1)}% {t('fromLastMonth')}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('pendingPayments')}
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(data.overview.pendingAmount)}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatNumber(data.paymentStatusData.find(p => p.status === 'PENDING')?.count || 0)} {t('pendingPaymentsCount')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Monthly Revenue Chart */}
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>{t('monthlyRevenue')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={data.monthlyRevenue}>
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
                  formatter={(value: number) => [formatCurrency(value), t('revenue')]}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="hsl(var(--primary))" 
                  fill="hsl(var(--primary))"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Payment Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>{t('paymentDistribution')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.paymentStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="amount"
                >
                  {data.paymentStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
            
            <div className="flex flex-wrap gap-2 mt-4">
              {data.paymentStatusData.map((item, index) => (
                <Badge 
                  key={item.status} 
                  variant="outline"
                  className="flex items-center gap-1"
                >
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  {item.status}: {formatCurrency(item.amount)}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Enrollment Trend */}
        <Card>
          <CardHeader>
            <CardTitle>{t('enrollmentTrend')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.monthlyRevenue}>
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
                />
                <Tooltip 
                  labelFormatter={(value) => value}
                  formatter={(value: number) => [formatNumber(value), t('enrollments')]}
                />
                <Line 
                  type="monotone" 
                  dataKey="enrollments" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Course Revenue and Fee Status */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Course Revenue Ranking */}
        <Card>
          <CardHeader>
            <CardTitle>{t('courseRevenue')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.courseRevenue.map((course, index) => (
                <div key={course.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-medium text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{isRTL ? course.nameAr : course.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatNumber(course.enrollments)} {t('students')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatCurrency(course.totalRevenue)}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(course.fee)} {t('perStudent')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Fee Status Overview */}
        <Card>
          <CardHeader>
            <CardTitle>{t('feeStatusOverview')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(data.feeStatusSummary).map(([status, statusData]) => (
                <div key={status} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`h-3 w-3 rounded-full ${
                      status === 'PAID' ? 'bg-green-500' :
                      status === 'PENDING' ? 'bg-yellow-500' :
                      status === 'OVERDUE' ? 'bg-red-500' :
                      'bg-orange-500'
                    }`} />
                    <span className="font-medium">{status}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatNumber(statusData.count)}</p>
                    <p className="text-sm text-muted-foreground">
                      {((statusData.count / data.overview.totalEnrollments) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}