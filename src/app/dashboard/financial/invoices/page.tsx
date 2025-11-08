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
  FileText,
  AlertCircle,
  CheckCircle,
  Clock,
  Send,
  Ban
} from 'lucide-react'
import { useInvoices, type InvoiceFilters } from '@/lib/hooks/useInvoices'
import { useI18n } from '@/lib/hooks/useI18n'
import { InvoiceForm } from '@/components/financial/InvoiceForm'
import { FinancialNav } from '@/components/financial/FinancialNav'

const INVOICE_STATUSES = ['DRAFT', 'SENT', 'VIEWED', 'PAID', 'OVERDUE', 'CANCELLED']

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'PAID':
      return <CheckCircle className="h-4 w-4 text-green-600" />
    case 'SENT':
      return <Send className="h-4 w-4 text-blue-600" />
    case 'VIEWED':
      return <Eye className="h-4 w-4 text-purple-600" />
    case 'DRAFT':
      return <Edit className="h-4 w-4 text-gray-600" />
    case 'OVERDUE':
      return <AlertCircle className="h-4 w-4 text-red-600" />
    case 'CANCELLED':
      return <Ban className="h-4 w-4 text-red-600" />
    default:
      return <Clock className="h-4 w-4 text-gray-600" />
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'PAID':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'SENT':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    case 'VIEWED':
      return 'bg-purple-100 text-purple-800 border-purple-200'
    case 'DRAFT':
      return 'bg-gray-100 text-gray-800 border-gray-200'
    case 'OVERDUE':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'CANCELLED':
      return 'bg-red-100 text-red-800 border-red-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

export default function InvoicesPage() {
  const { t, i18n } = useTranslation('financial')
  const { isRTL } = useI18n()
   
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showInvoiceForm, setShowInvoiceForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  
  const {
    data,
    isLoading,
    error,
    filters,
    updateFilters,
    refreshInvoices,
    updateInvoice,
    deleteInvoice,
    formatCurrency,
    formatDate,
  } = useInvoices({
    page: 1,
    limit: 10,
    sortBy: 'issueDate',
    sortOrder: 'desc'
  })

  // Export functions
  const exportToCSV = () => {
    if (!data?.invoices.length) return

    const headers = [
      'Invoice Number',
      'Student Name',
      'Issue Date',
      'Due Date',
      'Total Amount',
      'Status',
      'Paid Amount'
    ].join(',')

    const csvContent = [
      headers,
      ...data.invoices.map(invoice => [
        invoice.invoiceNumber,
        invoice.student.name,
        new Date(invoice.issueDate).toLocaleDateString(),
        new Date(invoice.dueDate).toLocaleDateString(),
        invoice.totalAmount,
        invoice.status,
        invoice.payments.reduce((sum, p) => sum + p.amount, 0)
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `invoices-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  const handleStatusUpdate = async (invoiceId: string, newStatus: string) => {
    try {
       
      await updateInvoice(invoiceId, { status: newStatus as any })
    } catch (error) {
      console.error('Failed to update invoice status:', error)
    }
  }

  const handleDelete = async (invoiceId: string) => {
    if (confirm(t('confirmDeleteInvoice'))) {
      try {
        await deleteInvoice(invoiceId)
      } catch (error) {
        console.error('Failed to delete invoice:', error)
      }
    }
  }

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    updateFilters({ search: value, page: 1 })
  }

  const handleFilterChange = (key: keyof InvoiceFilters, value: string | undefined) => {
    updateFilters({ [key]: value, page: 1 })
  }

  const handleSort = (column: string) => {
    const newOrder = filters.sortBy === column && filters.sortOrder === 'asc' ? 'desc' : 'asc'
    updateFilters({ sortBy: column, sortOrder: newOrder })
  }

  const handlePageChange = (page: number) => {
    updateFilters({ page })
  }

   
  const calculatePaidAmount = (invoice: any) => {
     
    return invoice.payments.reduce((sum: number, payment: any) => 
      payment.status === 'COMPLETED' ? sum + payment.amount : sum, 0
    )
  }

   
  const calculateRemainingAmount = (invoice: any) => {
    return invoice.totalAmount - calculatePaidAmount(invoice)
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
          <p className="text-red-600">{t('error')}: {error}</p>
          <Button onClick={refreshInvoices} className="mt-2">
            {t('retry')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <FinancialNav className="w-fit" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('invoices')}
          </h1>
          <p className="text-muted-foreground">
            {t('invoicesSubtitle')}
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={exportToCSV} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            {t('export')}
          </Button>
          
          <Button onClick={refreshInvoices} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('refresh')}
          </Button>
          
          <Button size="sm" onClick={() => setShowInvoiceForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t('createInvoice')}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {data?.summary && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t('totalInvoiced')}
              </CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(data.summary.totalAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
              </div>
              <p className="text-xs text-muted-foreground">
                {data.pagination.totalCount} {t('totalInvoices')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t('paidAmount')}
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(data.summary.paidAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
              </div>
              <p className="text-xs text-muted-foreground">
                {((data.summary.paidAmount / data.summary.totalAmount) * 100).toFixed(1)}% {t('collected')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t('pendingAmount')}
              </CardTitle>
              <Clock className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {formatCurrency(data.summary.pendingAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
              </div>
              <p className="text-xs text-muted-foreground">
                {((data.summary.pendingAmount / data.summary.totalAmount) * 100).toFixed(1)}% {t('outstanding')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t('overdue')}
              </CardTitle>
              <AlertCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {data.summary.statusBreakdown.find(s => s.status === 'OVERDUE')?.count || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatCurrency(data.summary.statusBreakdown.find(s => s.status === 'OVERDUE')?.amount || 0, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
              </p>
            </CardContent>
          </Card>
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
                  placeholder={t('searchInvoicesPlaceholder')}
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
                  {INVOICE_STATUSES.map(status => (
                    <SelectItem key={status} value={status}>
                      {t(`invoiceStatus.${status.toLowerCase()}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('issueDate')}</label>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  placeholder={t('startDate')}
                />
                <Input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  placeholder={t('endDate')}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('invoicesTable')}</CardTitle>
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
                      onClick={() => handleSort('invoiceNumber')}
                    >
                      <div className="flex items-center gap-2">
                        {t('invoiceNumber')}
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
                      onClick={() => handleSort('issueDate')}
                    >
                      <div className="flex items-center gap-2">
                        {t('issueDate')}
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort('dueDate')}
                    >
                      <div className="flex items-center gap-2">
                        {t('dueDate')}
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort('totalAmount')}
                    >
                      <div className="flex items-center gap-2">
                        {t('amount')}
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead>{t('status')}</TableHead>
                    <TableHead>{t('paid')}</TableHead>
                    <TableHead>{t('remaining')}</TableHead>
                    <TableHead>{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-mono text-sm font-medium">
                        {invoice.invoiceNumber}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{invoice.student.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {invoice.student.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {formatDate(invoice.issueDate, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </TableCell>
                      <TableCell>
                        <div className={`${
                          new Date(invoice.dueDate) < new Date() && invoice.status !== 'PAID'
                            ? 'text-red-600 font-medium' 
                            : ''
                        }`}>
                          {formatDate(invoice.dueDate, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(invoice.totalAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(invoice.status)}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(invoice.status)}
                            {t(`invoiceStatus.${invoice.status.toLowerCase()}`)}
                          </div>
                        </Badge>
                      </TableCell>
                      <TableCell className="text-green-600 font-medium">
                        {formatCurrency(calculatePaidAmount(invoice), i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className={calculateRemainingAmount(invoice) > 0 ? 'text-red-600' : 'text-green-600'}>
                          {formatCurrency(calculateRemainingAmount(invoice), i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedInvoice(invoice)
                              setShowDetails(true)
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          
                          <Select 
                            value={invoice.status}
                            onValueChange={(value) => handleStatusUpdate(invoice.id, value)}
                          >
                            <SelectTrigger className="w-24 h-8">
                              <Edit className="h-3 w-3" />
                            </SelectTrigger>
                            <SelectContent>
                              {INVOICE_STATUSES.map(status => (
                                <SelectItem key={status} value={status}>
                                  {t(`invoiceStatus.${status.toLowerCase()}`)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          
                          {invoice.status === 'DRAFT' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(invoice.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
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

      {/* Invoice Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('invoiceDetails')}</DialogTitle>
            <DialogDescription>
              {selectedInvoice && t('invoiceDetailsFor', { number: selectedInvoice.invoiceNumber })}
            </DialogDescription>
          </DialogHeader>
          
          {selectedInvoice && (
            <div className="space-y-6">
              {/* Invoice Header */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('invoiceNumber')}
                  </label>
                  <p className="font-mono font-bold text-lg">{selectedInvoice.invoiceNumber}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('status')}
                  </label>
                  <div className="mt-1">
                    <Badge className={getStatusColor(selectedInvoice.status)}>
                      {getStatusIcon(selectedInvoice.status)}
                      {t(`invoiceStatus.${selectedInvoice.status.toLowerCase()}`)}
                    </Badge>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('issueDate')}
                  </label>
                  <p>{formatDate(selectedInvoice.issueDate, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    {t('dueDate')}
                  </label>
                  <p className={
                    new Date(selectedInvoice.dueDate) < new Date() && selectedInvoice.status !== 'PAID'
                      ? 'text-red-600 font-medium' 
                      : ''
                  }>
                    {formatDate(selectedInvoice.dueDate, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                  </p>
                </div>
              </div>

              {/* Student Information */}
              <div>
                <h4 className="font-medium mb-2">{t('studentInformation')}</h4>
                <div className="grid gap-2 p-3 border rounded-lg">
                  <div className="font-medium">{selectedInvoice.student.name}</div>
                  <div className="text-sm text-muted-foreground">{selectedInvoice.student.email}</div>
                  {selectedInvoice.student.phone && (
                    <div className="text-sm text-muted-foreground">{selectedInvoice.student.phone}</div>
                  )}
                  {selectedInvoice.student.address && (
                    <div className="text-sm text-muted-foreground">{selectedInvoice.student.address}</div>
                  )}
                </div>
              </div>

              {/* Invoice Items */}
              <div>
                <h4 className="font-medium mb-2">{t('invoiceItems')}</h4>
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('description')}</TableHead>
                        <TableHead className="text-right">{t('quantity')}</TableHead>
                        <TableHead className="text-right">{t('unitPrice')}</TableHead>
                        <TableHead className="text-right">{t('total')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      { }
                      {selectedInvoice.items.map((item: any, index: number) => (
                        <TableRow key={index}>
                          <TableCell>
                            <div>
                              <div className="font-medium">
                                {isRTL ? item.descriptionAr || item.description : item.description}
                              </div>
                              {item.course && (
                                <div className="text-sm text-muted-foreground">
                                  {isRTL ? item.course.nameAr : item.course.name} ({item.course.courseCode})
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(item.unitPrice, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(item.totalPrice, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Invoice Totals */}
              <div className="border-t pt-4">
                <div className="flex justify-end">
                  <div className="w-full max-w-sm space-y-2">
                    <div className="flex justify-between">
                      <span>{t('subtotal')}:</span>
                      <span className="font-medium">
                        {formatCurrency(selectedInvoice.subtotal, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </span>
                    </div>
                    
                    {selectedInvoice.taxRate > 0 && (
                      <div className="flex justify-between">
                        <span>{t('tax')} ({selectedInvoice.taxRate}%):</span>
                        <span className="font-medium">
                          {formatCurrency(selectedInvoice.taxAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                        </span>
                      </div>
                    )}
                    
                    {selectedInvoice.discountAmount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>{t('discount')}:</span>
                        <span className="font-medium">
                          -{formatCurrency(selectedInvoice.discountAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex justify-between text-lg font-bold border-t pt-2">
                      <span>{t('total')}:</span>
                      <span>
                        {formatCurrency(selectedInvoice.totalAmount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </span>
                    </div>
                    
                    <div className="flex justify-between text-green-600">
                      <span>{t('paid')}:</span>
                      <span className="font-medium">
                        {formatCurrency(calculatePaidAmount(selectedInvoice), i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </span>
                    </div>
                    
                    <div className="flex justify-between text-red-600 font-medium">
                      <span>{t('remaining')}:</span>
                      <span>
                        {formatCurrency(calculateRemainingAmount(selectedInvoice), i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment History */}
              {selectedInvoice.payments && selectedInvoice.payments.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">{t('paymentHistory')}</h4>
                  <div className="space-y-2">
                    { }
                    {selectedInvoice.payments.map((payment: any, index: number) => (
                      <div key={index} className="flex justify-between items-center p-2 border rounded">
                        <div>
                          <span className="font-medium">{payment.receiptNumber}</span>
                          <span className="text-sm text-muted-foreground ml-2">
                            {formatDate(payment.paymentDate, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {formatCurrency(payment.amount, i18n.language === 'ar' ? 'ar-SA' : 'en-US')}
                          </span>
                          <Badge className={getStatusColor(payment.status)}>
                            {payment.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedInvoice.notes && (
                <div>
                  <h4 className="font-medium mb-2">{t('notes')}</h4>
                  <p className="text-sm text-muted-foreground p-3 border rounded-lg bg-gray-50">
                    {selectedInvoice.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Invoice Form Dialog */}
      <InvoiceForm
        open={showInvoiceForm}
        onOpenChange={setShowInvoiceForm}
        onSuccess={refreshInvoices}
      />
    </div>
  )
}