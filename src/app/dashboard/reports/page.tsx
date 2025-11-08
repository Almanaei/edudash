'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { format } from 'date-fns'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LoadingSpinner } from '@/components/ui/loading'
import { useReports, type ReportOptions, type ReportData } from '@/lib/hooks/useReports'
import { 
  FileText, 
  Users, 
  GraduationCap, 
  BookOpen, 
  CreditCard, 
  UserCheck, 
  Download,
  Calendar,
  BarChart3,
  TrendingUp,
  PieChart
} from 'lucide-react'
import { toast } from 'sonner'

const reportTypes = [
  { key: 'students', icon: Users },
  { key: 'teachers', icon: GraduationCap },
  { key: 'courses', icon: BookOpen },
  { key: 'enrollments', icon: UserCheck },
  { key: 'payments', icon: CreditCard },
]

// Helper function to get appropriate icons for summary statistics
const getSummaryIcon = (key: string) => {
  switch (key.toLowerCase()) {
    case 'totalstudents':
    case 'activestudents':
    case 'inactivestudents':
      return <Users className="h-6 w-6" />
    case 'totalteachers':
    case 'activeteachers':
    case 'inactiveteachers':
      return <GraduationCap className="h-6 w-6" />
    case 'totalcourses':
    case 'activecourses':
    case 'inactivecourses':
      return <BookOpen className="h-6 w-6" />
    case 'totalenrollments':
    case 'activeenrollments':
    case 'completedenrollments':
      return <UserCheck className="h-6 w-6" />
    case 'totalpayments':
    case 'totalamount':
    case 'completedamount':
    case 'collectionrate':
      return <CreditCard className="h-6 w-6" />
    default:
      return <BarChart3 className="h-5 w-5" />
  }
}

export default function ReportsPage() {
  const { t, i18n } = useTranslation(['reports', 'common'])
  const [selectedReport, setSelectedReport] = useState('students')
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    courseId: '',
    studentId: '',
    teacherId: '',
  })

  const { generateReport, downloadReport, isGenerating, error } = useReports()

  // Helper function to format cell values appropriately
  const formatCellValue = (value: any): string => {
    if (value === null || value === undefined) {
      return '-'
    }
    
    if (typeof value === 'boolean') {
      return value ? t('reports:yes') : t('reports:no')
    }
    
    if (typeof value === 'object') {
      if (value instanceof Date) {
        return format(value, 'PPp')
      }
      return JSON.stringify(value)
    }
    
    if (typeof value === 'number') {
      // Format currency if it looks like an amount
      if (value > 1000 && Number.isInteger(value)) {
        return value.toLocaleString()
      }
      return value.toString()
    }
    
    return String(value)
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleGenerateReport = async (format: 'json' | 'csv' | 'pdf' = 'json') => {
    try {
      const options: ReportOptions = {
        type: selectedReport as any,
        format,
        locale: i18n.language as 'en' | 'ar',
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value !== '')
        )
      }

      if (format === 'json') {
        const data = await generateReport(options)
        setReportData(data)
        toast.success(t('reports:generated'))
      } else {
        await downloadReport(options as any)
        toast.success(t('reports:downloaded'))
      }
    } catch (error) {
      console.error('Failed to generate report:', error)
      toast.error(t('reports:generateFailed'))
    }
  }

  const selectedReportConfig = reportTypes.find(r => r.key === selectedReport)

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{t('reports:title')}</h1>
          <p className="text-muted-foreground">{t('reports:description')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {t('reports:selectType')}
              </CardTitle>
              <CardDescription>
                {t('reports:selectTypeDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {reportTypes.map((report) => {
                const Icon = report.icon
                return (
                  <div
                    key={report.key}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedReport === report.key
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedReport(report.key)}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 text-primary" />
                      <div className="flex-1">
                        <p className="font-medium">{t(`reports:types.${report.key}.title`)}</p>
                        <p className="text-xs text-muted-foreground">
                          {t(`reports:types.${report.key}.description`)}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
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
                {(selectedReport === 'enrollments' || selectedReport === 'courses') && (
                  <div>
                    <Label htmlFor="courseId">{t('reports:courseId')}</Label>
                    <Input
                      id="courseId"
                      value={filters.courseId}
                      onChange={(e) => handleFilterChange('courseId', e.target.value)}
                      placeholder={t('reports:courseIdPlaceholder')}
                    />
                  </div>
                )}
                {(selectedReport === 'students' || selectedReport === 'payments' || selectedReport === 'enrollments') && (
                  <div>
                    <Label htmlFor="studentId">{t('reports:studentId')}</Label>
                    <Input
                      id="studentId"
                      value={filters.studentId}
                      onChange={(e) => handleFilterChange('studentId', e.target.value)}
                      placeholder={t('reports:studentIdPlaceholder')}
                    />
                  </div>
                )}
                {(selectedReport === 'teachers' || selectedReport === 'courses') && (
                  <div>
                    <Label htmlFor="teacherId">{t('reports:teacherId')}</Label>
                    <Input
                      id="teacherId"
                      value={filters.teacherId}
                      onChange={(e) => handleFilterChange('teacherId', e.target.value)}
                      placeholder={t('reports:teacherIdPlaceholder')}
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Generate Actions */}
          <Card>
            <CardHeader>
              <CardTitle>{t('reports:generate')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => handleGenerateReport('json')}
                disabled={isGenerating}
                className="w-full"
              >
                {isGenerating && <LoadingSpinner size="sm" className="mr-2" />}
                <BarChart3 className="h-4 w-4 mr-2" />
                {t('reports:viewReport')}
              </Button>
              
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleGenerateReport('csv')}
                  disabled={isGenerating}
                  size="sm"
                >
                  <Download className="h-4 w-4 mr-1" />
                  {t('reports:exportCsv')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleGenerateReport('pdf')}
                  disabled={isGenerating}
                  size="sm"
                >
                  <Download className="h-4 w-4 mr-1" />
                  {t('reports:exportPdf')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Report Results */}
        <div className="lg:col-span-2">
          {reportData ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {selectedReportConfig && <selectedReportConfig.icon className="h-5 w-5" />}
                  {t(`reports:types.${selectedReport}.title`)} {t('reports:results')}
                </CardTitle>
                <CardDescription>
                  {t('reports:generatedAt')}: {format(new Date(reportData.generatedAt), 'PPpp')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="summary" className="space-y-4">
                  <TabsList>
                    <TabsTrigger value="summary" className="flex items-center gap-2">
                      <PieChart className="h-4 w-4" />
                      {t('reports:summary')}
                    </TabsTrigger>
                    <TabsTrigger value="data" className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {t('reports:data')}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="summary" className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(reportData.summary).map(([key, value]) => (
                        <Card key={key}>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="text-2xl font-bold">
                                  {typeof value === 'object' && value !== null ? (
                                    <div className="text-sm space-y-1">
                                      {Object.entries(value as Record<string, any>).map(([subKey, subValue]) => (
                                        <div key={subKey} className="flex justify-between">
                                          <span className="capitalize">{subKey}:</span>
                                          <span className="font-bold">{String(subValue)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    value?.toString() || '-'
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground capitalize mt-2">
                                  {key.replace(/([A-Z])/g, ' $1').trim()}
                                </p>
                              </div>
                              <div className="text-primary">
                                {getSummaryIcon(key)}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="data" className="space-y-4">
                    <div className="flex justify-between items-center mb-4">
                      <div className="text-sm text-muted-foreground">
                        {t('reports:totalRecords')}: {reportData.data.length}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleGenerateReport('csv')}
                          disabled={isGenerating}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          {t('reports:exportCsv')}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleGenerateReport('pdf')}
                          disabled={isGenerating}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          {t('reports:exportPdf')}
                        </Button>
                      </div>
                    </div>
                    
                    {reportData.data.length > 0 ? (
                      <div className="border rounded-lg">
                        <div className="max-h-96 overflow-auto">
                          <table className="w-full">
                            <thead className="bg-muted/50 sticky top-0">
                              <tr>
                                {Object.keys(reportData.data[0]).slice(0, 6).map((key) => (
                                  <th key={key} className="text-left p-2 text-xs font-medium">
                                    {key.replace(/([A-Z])/g, ' $1').trim()}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {reportData.data.slice(0, 50).map((item, index) => (
                                <tr key={index} className="border-t hover:bg-muted/25">
                                  {Object.keys(item).slice(0, 6).map((key) => (
                                    <td key={key} className="p-2 text-xs">
                                      {formatCellValue(item[key])}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {reportData.data.length > 50 && (
                          <div className="text-center py-4 text-muted-foreground border-t bg-muted/25">
                            <p className="text-sm">
                              {t('reports:showingFirst50')} {reportData.data.length} {t('reports:records')}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        {t('reports:noData')}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <TrendingUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">{t('reports:noReportGenerated')}</h3>
                <p className="text-muted-foreground mb-4">{t('reports:selectAndGenerate')}</p>
                {error && (
                  <div className="text-red-500 text-sm mt-2">
                    {t('reports:error')}: {error}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
