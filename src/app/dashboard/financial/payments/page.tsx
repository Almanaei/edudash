'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
} from '@/components/ui/dialog'
import { 
  Search,
  Download,
  Plus,
  Eye,
  Edit,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  DollarSign,
  CreditCard,
  AlertCircle,
  CheckCircle,
  XCircle,
  RotateCcw
} from 'lucide-react'
import { usePayments, type PaymentFilters } from '@/lib/hooks/usePayments'
import { useI18n } from '@/lib/hooks/useI18n'
import { PaymentForm } from '@/components/financial/PaymentForm'

const PAYMENT_STATUSES = ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED']
const PAYMENT_METHODS = ['CASH', 'BANK_TRANSFER', 'CREDIT_CARD', 'CHEQUE', 'ONLINE']

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return <CheckCircle className="h-4 w-4 text-green-600" />
    case 'PENDING':
      return <AlertCircle className="h-4 w-4 text-yellow-600" />
    case 'FAILED':
      return <XCircle className="h-4 w-4 text-red-600" />
    case 'REFUNDED':
      return <RotateCcw className="h-4 w-4 text-blue-600" />
    default:
      return <AlertCircle className="h-4 w-4 text-gray-600" />
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'FAILED':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'REFUNDED':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

const getMethodIcon = (method: string) => {
  switch (method) {
    case 'CREDIT_CARD':
      return <CreditCard className="h-4 w-4" />
    case 'CASH':
      return <DollarSign className="h-4 w-4" />
    default:
      return <CreditCard className="h-4 w-4" />
  }
}

export default function PaymentsPage() {
  const { t, i18n } = useTranslation('financial')
  const { isRTL } = useI18n()
  const [selectedPayment, setSelectedPayment] = useState<any>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  
  const {
    data,
    isLoading,
    error,
    filters,
    updateFilters,
    refreshPayments,
    updatePayment,
    deletePayment,
    formatCurrency,
    formatDate,
  } = usePayments({
    page: 1,
    limit: 10,
    sortBy: 'paymentDate',
    sortOrder: 'desc'
  })

  // Export functions
  const exportToCSV = () => {
    if (!data?.payments.length) return

    const headers = [
      'Transaction ID',
      'Student Name',
      'Amount',
      'Method',
      'Status',
      'Payment Date',
      'Course'
    ].join(',')

    const csvContent = [
      headers,
      ...data.payments.map(payment => [
        payment.receiptNumber,
        payment.student.name,
        payment.amount,
        payment.paymentMethod,
        payment.status,
        new Date(payment.paymentDate).toLocaleDateString(),
        payment.student.enrollments.map(e => e.course.name).join('; ')
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `payments-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  const handleStatusUpdate = async (paymentId: string, newStatus: string) => {
    try {
      await updatePayment(paymentId, { status: newStatus as any })
    } catch (error) {
      console.error('Failed to update payment status:', error)
    }
  }

  const handleDelete = async (paymentId: string) => {
    if (confirm(t('confirmDelete'))) {
      try {
        await deletePayment(paymentId)
      } catch (error) {
        console.error('Failed to delete payment:', error)
      }
    }
  }

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    updateFilters({ search: value, page: 1 })
  }

  const handleFilterChange = (key: keyof PaymentFilters, value: any) => {
    updateFilters({ [key]: value, page: 1 })
  }

  const handleSort = (column: string) => {
    const newOrder = filters.sortBy === column && filters.sortOrder === 'asc' ? 'desc' : 'asc'
    updateFilters({ sortBy: column, sortOrder: newOrder })
  }

  const handlePageChange = (page: number) => {
    updateFilters({ page })
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
          <p className="text-red-600">{t('error')}: {error}</p>
          <Button onClick={refreshPayments} className="mt-2">
            {t('retry')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('payments')}
          </h1>
          <p className="text-muted-foreground">
            {t('paymentsSubtitle')}
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={exportToCSV} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            {t('export')}
          </Button>
          
          <Button onClick={refreshPayments} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('refresh')}
          </Button>
          
          <Button size="sm" onClick={() => setShowPaymentForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t('addPayment')}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {data?.summary && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t('totalAmount')}
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(data.summary.totalAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
              </div>
              <p className="text-xs text-muted-foreground">
                {data.pagination.totalCount} {t('totalPayments')}
              </p>
            </CardContent>
          </Card>

          {data.summary.statusBreakdown.map((status) => (
            <Card key={status.status}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {t(`status.${status.status.toLowerCase()}`)}
                </CardTitle>
                {getStatusIcon(status.status)}
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {status.count}
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(status.amount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('filters')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Search */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('search')}</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder={t('searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('status')}</label>
              <Select
                value={filters.status || 'ALL'}
                onValueChange={(value) => handleFilterChange('status', value === 'ALL' ? undefined : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('allStatuses')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t('allStatuses')}</SelectItem>
                  {PAYMENT_STATUSES.map(status => (
                    <SelectItem key={status} value={status}>
                      {t(`status.${status.toLowerCase()}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Method Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('paymentMethod')}</label>
              <Select
                value={filters.method || 'ALL'}
                onValueChange={(value) => handleFilterChange('method', value === 'ALL' ? undefined : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('allMethods')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t('allMethods')}</SelectItem>
                  {PAYMENT_METHODS.map(method => (
                    <SelectItem key={method} value={method}>
                      {t(method.toLowerCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('dateRange')}</label>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                />
                <Input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('paymentsTable')}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort('receiptNumber')}
                    >
                      <div className="flex items-center gap-2">
                        {t('transactionId')}
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort('student.name')}
                    >
                      <div className="flex items-center gap-2">
                        {t('student')}
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort('amount')}
                    >
                      <div className="flex items-center gap-2">
                        {t('amount')}
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead>{t('method')}</TableHead>
                    <TableHead>{t('status')}</TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort('paymentDate')}
                    >
                      <div className="flex items-center gap-2">
                        {t('paymentDate')}
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead>{t('course')}</TableHead>
                    <TableHead>{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-mono text-sm">
                        {payment.receiptNumber}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{payment.student.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {payment.student.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(payment.amount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getMethodIcon(payment.paymentMethod)}
                          {t(payment.paymentMethod.toLowerCase())}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(payment.status)}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(payment.status)}
                            {t(`status.${payment.status.toLowerCase()}`)}
                          </div>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {formatDate(payment.paymentDate, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </TableCell>
                      <TableCell>
                        {payment.student.enrollments.length > 0 ? (
                          <div className="text-sm">
                            {payment.student.enrollments.slice(0, 2).map(enrollment => (
                              <div key={enrollment.course.id}>
                                {isRTL ? enrollment.course.nameAr : enrollment.course.name}
                              </div>
                            ))}
                            {payment.student.enrollments.length > 2 && (
                              <div className="text-muted-foreground">
                                +{payment.student.enrollments.length - 2} {t('more')}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">{t('noCourse')}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedPayment(payment)
                              setShowDetails(true)
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          
                          <Select 
                            value={payment.status}
                            onValueChange={(value) => handleStatusUpdate(payment.id, value)}
                          >
                            <SelectTrigger className="w-24 h-8">
                              <Edit className="h-3 w-3" />
                            </SelectTrigger>
                            <SelectContent>
                              {PAYMENT_STATUSES.map(status => (
                                <SelectItem key={status} value={status}>
                                  {t(`status.${status.toLowerCase()}`)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(payment.id)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {data?.pagination && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    {t('showingResults', {
                      start: (data.pagination.currentPage - 1) * data.pagination.limit + 1,
                      end: Math.min(data.pagination.currentPage * data.pagination.limit, data.pagination.totalCount),
                      total: data.pagination.totalCount
                    })}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(data.pagination.currentPage - 1)}
                      disabled={!data.pagination.hasPreviousPage}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {t('previous')}
                    </Button>
                    
                    <span className="text-sm">
                      {t('pageOf', {
                        current: data.pagination.currentPage,
                        total: data.pagination.totalPages
                      })}
                    </span>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(data.pagination.currentPage + 1)}
                      disabled={!data.pagination.hasNextPage}
                    >
                      {t('next')}
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('paymentDetails')}</DialogTitle>
            <DialogDescription>
              {selectedPayment && t('paymentDetailsFor', { id: selectedPayment.receiptNumber })}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('transactionId')}
                  </label>
                  <p className="font-mono">{selectedPayment.receiptNumber}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('amount')}
                  </label>
                  <p className="text-lg font-bold">
                    {formatCurrency(selectedPayment.amount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                  </p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('student')}
                  </label>
                  <p>{selectedPayment.student.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedPayment.student.email}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('paymentDate')}
                  </label>
                  <p>{formatDate(selectedPayment.paymentDate, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('method')}
                  </label>
                  <p>{t(selectedPayment.paymentMethod.toLowerCase())}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('status')}
                  </label>
                  <Badge className={getStatusColor(selectedPayment.status)}>
                    {getStatusIcon(selectedPayment.status)}
                    {t(`status.${selectedPayment.status.toLowerCase()}`)}
                  </Badge>
                </div>
              </div>
              
              {selectedPayment.description && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('description')}
                  </label>
                  <p>{selectedPayment.description}</p>
                </div>
              )}
              
              {selectedPayment.student.enrollments.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('enrolledCourses')}
                  </label>
                  <div className="space-y-2 mt-2">
                    {selectedPayment.student.enrollments.map((enrollment: any) => (
                      <div key={enrollment.course.id} className="flex justify-between items-center p-2 border rounded">
                        <span>{isRTL ? enrollment.course.nameAr : enrollment.course.name}</span>
                        <span className="font-medium">
                          {formatCurrency(enrollment.course.fee, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment Form Dialog */}
      <PaymentForm
        open={showPaymentForm}
        onOpenChange={setShowPaymentForm}
        onSuccess={refreshPayments}
      />
    </div>
  )
}