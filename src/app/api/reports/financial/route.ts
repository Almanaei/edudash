import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const financialReportQuerySchema = z.object({
  format: z.enum(['json', 'csv', 'pdf']).default('json'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  courseId: z.string().nullable().optional(),
  studentId: z.string().nullable().optional(),
  paymentStatus: z.enum(['COMPLETED', 'PENDING', 'FAILED', 'REFUNDED']).nullable().optional(),
  feesStatus: z.enum(['PAID', 'PENDING', 'OVERDUE', 'PARTIAL']).nullable().optional(),
  period: z.enum(['week', 'month', 'quarter', 'year']).default('month'),
  year: z.coerce.number().default(new Date().getFullYear()),
  locale: z.enum(['en', 'ar']).default('en'),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    
    // Build query object, only including parameters that are present
    const queryParams: any = {
      format: searchParams.get('format') || 'json',
      period: searchParams.get('period') || 'month',
      year: searchParams.get('year') || new Date().getFullYear().toString(),
      locale: searchParams.get('locale') || 'en',
    }

    // Only include optional parameters if they exist
    if (searchParams.has('startDate')) queryParams.startDate = searchParams.get('startDate')
    if (searchParams.has('endDate')) queryParams.endDate = searchParams.get('endDate')
    if (searchParams.has('courseId')) queryParams.courseId = searchParams.get('courseId')
    if (searchParams.has('studentId')) queryParams.studentId = searchParams.get('studentId')
    if (searchParams.has('paymentStatus')) queryParams.paymentStatus = searchParams.get('paymentStatus')
    if (searchParams.has('feesStatus')) queryParams.feesStatus = searchParams.get('feesStatus')

    const query = financialReportQuerySchema.parse(queryParams)

    // Check permissions
    const user = await prisma.user.findUnique({
      where: { email: session.user.email! },
      include: { permissions: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const canViewReports = user.role === 'SUPER_ADMIN' || 
                          user.role === 'ADMIN' || 
                          user.permissions.some(p => p.name === 'VIEW_FINANCIAL_REPORTS')

    if (!canViewReports) {
      return NextResponse.json({ 
        error: 'Insufficient permissions to view financial reports' 
      }, { status: 403 })
    }

    // Generate financial report data
    const reportData = await generateFinancialReport(query)

    // Return data based on format
    if (query.format === 'json') {
      return NextResponse.json(reportData)
    }

    if (query.format === 'csv') {
      const csv = await generateFinancialCSV(reportData, query.locale)
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="financial_report_${new Date().toISOString().split('T')[0]}.csv"`,
        },
      })
    }

    if (query.format === 'pdf') {
      const pdfBuffer = await generateFinancialPDF(reportData, query.locale)
      return new NextResponse(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="financial_report_${new Date().toISOString().split('T')[0]}.pdf"`,
        },
      })
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Validation error:', error.issues)
      return NextResponse.json({ 
        error: 'Validation failed', 
        details: error.issues 
      }, { status: 400 })
    }
    
    console.error('Error generating financial report:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function generateFinancialReport(query: any) {
  const startDate = query.startDate ? new Date(query.startDate) : new Date(query.year, 0, 1)
  const endDate = query.endDate ? new Date(query.endDate) : new Date(query.year, 11, 31)

  // Build filter conditions
  const paymentWhereClause: any = {
    paymentDate: {
      gte: startDate,
      lte: endDate
    }
  }

  const enrollmentWhereClause: any = {
    enrollmentDate: {
      gte: startDate,
      lte: endDate
    }
  }

  if (query.paymentStatus) {
    paymentWhereClause.status = query.paymentStatus
  }

  if (query.studentId) {
    paymentWhereClause.studentId = query.studentId
    enrollmentWhereClause.studentId = query.studentId
  }

  if (query.courseId) {
    enrollmentWhereClause.courseId = query.courseId
  }

  // Fetch payments data
  const payments = await prisma.payment.findMany({
    where: paymentWhereClause,
    include: {
      student: {
        select: {
          id: true,
          name: true,
          feesStatus: true
        }
      }
    },
    orderBy: { paymentDate: 'desc' }
  })

  // Fetch enrollments data with course information
  const enrollments = await prisma.enrollment.findMany({
    where: enrollmentWhereClause,
    include: {
      student: {
        select: {
          id: true,
          name: true,
          feesStatus: true
        }
      },
      course: {
        select: {
          id: true,
          name: true,
          nameAr: true,
          fee: true
        }
      }
    },
    orderBy: { enrollmentDate: 'desc' }
  })

  // Fetch students data for fee status analysis
  const students = await prisma.student.findMany({
    select: {
      id: true,
      name: true,
      feesStatus: true,
      isActive: true,
      createdAt: true,
      payments: {
        where: {
          paymentDate: {
            gte: startDate,
            lte: endDate
          }
        },
        select: {
          amount: true,
          status: true,
          paymentDate: true
        }
      },
      enrollments: {
        where: {
          enrollmentDate: {
            gte: startDate,
            lte: endDate
          }
        },
        include: {
          course: {
            select: {
              fee: true
            }
          }
        }
      }
    }
  })

  // Calculate financial overview
  const totalRevenue = payments
    .filter(p => p.status === 'COMPLETED')
    .reduce((sum, p) => sum + p.amount, 0)

  const pendingAmount = payments
    .filter(p => p.status === 'PENDING')
    .reduce((sum, p) => sum + p.amount, 0)

  const failedAmount = payments
    .filter(p => p.status === 'FAILED')
    .reduce((sum, p) => sum + p.amount, 0)

  const refundedAmount = payments
    .filter(p => p.status === 'REFUNDED')
    .reduce((sum, p) => sum + p.amount, 0)

  const totalExpectedRevenue = enrollments.reduce((sum, e) => sum + (e.course?.fee || 0), 0)
  const collectionRate = totalExpectedRevenue > 0 ? (totalRevenue / totalExpectedRevenue) * 100 : 0

  // Calculate payment statistics by status
  const paymentsByStatus = {
    COMPLETED: payments.filter(p => p.status === 'COMPLETED'),
    PENDING: payments.filter(p => p.status === 'PENDING'),
    FAILED: payments.filter(p => p.status === 'FAILED'),
    REFUNDED: payments.filter(p => p.status === 'REFUNDED'),
  }

  const paymentStatusSummary = Object.entries(paymentsByStatus).map(([status, statusPayments]) => ({
    status,
    count: statusPayments.length,
    amount: statusPayments.reduce((sum, p) => sum + p.amount, 0),
    percentage: payments.length > 0 ? (statusPayments.length / payments.length) * 100 : 0
  }))

  // Calculate fees status distribution
  const feeStatusDistribution = {
    PAID: students.filter(s => s.feesStatus === 'PAID').length,
    PENDING: students.filter(s => s.feesStatus === 'PENDING').length,
    OVERDUE: students.filter(s => s.feesStatus === 'OVERDUE').length,
    PARTIAL: students.filter(s => s.feesStatus === 'PARTIAL').length,
  }

  // Calculate monthly revenue breakdown
  const monthlyRevenue = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1
    const monthPayments = payments.filter(p => {
      const paymentMonth = new Date(p.paymentDate).getMonth() + 1
      const paymentYear = new Date(p.paymentDate).getFullYear()
      return paymentMonth === month && paymentYear === query.year && p.status === 'COMPLETED'
    })

    const monthEnrollments = enrollments.filter(e => {
      const enrollmentMonth = new Date(e.enrollmentDate).getMonth() + 1
      const enrollmentYear = new Date(e.enrollmentDate).getFullYear()
      return enrollmentMonth === month && enrollmentYear === query.year
    })

    const monthNames = {
      en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
    }

    return {
      month,
      monthName: monthNames.en[i],
      monthNameAr: monthNames.ar[i],
      revenue: monthPayments.reduce((sum, p) => sum + p.amount, 0),
      paymentCount: monthPayments.length,
      enrollmentCount: monthEnrollments.length,
      expectedRevenue: monthEnrollments.reduce((sum, e) => sum + (e.course?.fee || 0), 0)
    }
  })

  // Calculate course revenue analysis
  const courseRevenue = enrollments.reduce((acc, enrollment) => {
    if (!enrollment.course) return acc

    const courseId = enrollment.course.id
    const courseFees = enrollment.course.fee || 0
    
    if (!acc[courseId]) {
      acc[courseId] = {
        id: courseId,
        name: enrollment.course.name,
        nameAr: enrollment.course.nameAr || enrollment.course.name,
        fees: courseFees,
        enrollments: 0,
        expectedRevenue: 0,
        actualRevenue: 0,
        collectionRate: 0
      }
    }

    acc[courseId].enrollments += 1
    acc[courseId].expectedRevenue += courseFees

    // Calculate actual revenue from payments for this student-course combination
    const studentPayments = payments.filter(p => 
      p.studentId === enrollment.studentId && 
      p.status === 'COMPLETED'
    )
    
    // Approximate course-specific revenue (distribute payment equally among enrollments)
    const courseSpecificPayments = studentPayments.reduce((sum, p) => sum + p.amount, 0)
    const studentEnrollmentCount = enrollments.filter(e => e.studentId === enrollment.studentId).length
    acc[courseId].actualRevenue += courseSpecificPayments / (studentEnrollmentCount || 1)

    return acc
  }, {} as Record<string, any>)

  // Convert to array and calculate collection rates
  const courseRevenueArray = Object.values(courseRevenue).map((course: any) => ({
    ...course,
    collectionRate: course.expectedRevenue > 0 ? (course.actualRevenue / course.expectedRevenue) * 100 : 0
  }))

  // Calculate top performing metrics
  const averageRevenuePerStudent = students.length > 0 ? totalRevenue / students.length : 0
  const averageRevenuePerEnrollment = enrollments.length > 0 ? totalRevenue / enrollments.length : 0

  // Outstanding amounts analysis
  const outstandingAmounts = students.map(student => {
    const totalPaid = student.payments
      .filter(p => p.status === 'COMPLETED')
      .reduce((sum, p) => sum + p.amount, 0)

    const totalExpected = student.enrollments.reduce((sum, e) => sum + (e.course?.fee || 0), 0)
    const outstanding = Math.max(0, totalExpected - totalPaid)

    return {
      studentId: student.id,
      studentName: student.name,
      feesStatus: student.feesStatus,
      totalExpected,
      totalPaid,
      outstanding,
      daysOverdue: student.feesStatus === 'OVERDUE' ? 
        Math.floor((new Date().getTime() - new Date(student.createdAt).getTime()) / (1000 * 60 * 60 * 24)) : 0
    }
  }).filter(item => item.outstanding > 0)

  // Summary statistics
  const summary = {
    totalRevenue,
    pendingAmount,
    failedAmount,
    refundedAmount,
    totalExpectedRevenue,
    collectionRate: Math.round(collectionRate * 100) / 100,
    totalPayments: payments.length,
    completedPayments: paymentsByStatus.COMPLETED.length,
    totalStudents: students.length,
    totalEnrollments: enrollments.length,
    averageRevenuePerStudent: Math.round(averageRevenuePerStudent * 100) / 100,
    averageRevenuePerEnrollment: Math.round(averageRevenuePerEnrollment * 100) / 100,
    totalOutstandingAmount: outstandingAmounts.reduce((sum, item) => sum + item.outstanding, 0),
    studentsWithOutstandingFees: outstandingAmounts.length,
    period: query.period,
    year: query.year,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString()
  }

  return {
    type: 'financial',
    summary,
    paymentStatusSummary,
    feeStatusDistribution,
    monthlyRevenue,
    courseRevenue: courseRevenueArray,
    outstandingAmounts,
    paymentsData: payments.slice(0, 100), // Limit for performance
    enrollmentsData: enrollments.slice(0, 100), // Limit for performance
    generatedAt: new Date().toISOString(),
    filters: {
      startDate: query.startDate,
      endDate: query.endDate,
      courseId: query.courseId,
      studentId: query.studentId,
      paymentStatus: query.paymentStatus,
      feesStatus: query.feesStatus,
      period: query.period,
      year: query.year
    }
  }
}

async function generateFinancialCSV(data: any, locale: string) {
  const escapeCSV = (value: any): string => {
    if (value === null || value === undefined) return ''
    const str = String(value)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'SAR'
    }).format(amount)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US')
  }

  // Create comprehensive CSV with multiple sections
  let csvContent = ''

  // Summary section
  csvContent += locale === 'ar' ? 'ملخص التقرير المالي\n' : 'Financial Report Summary\n'
  csvContent += locale === 'ar' ? 'المؤشر,القيمة\n' : 'Metric,Value\n'
  
  const summaryEntries = [
    [locale === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue', formatCurrency(data.summary.totalRevenue)],
    [locale === 'ar' ? 'المبلغ المعلق' : 'Pending Amount', formatCurrency(data.summary.pendingAmount)],
    [locale === 'ar' ? 'المبلغ الفاشل' : 'Failed Amount', formatCurrency(data.summary.failedAmount)],
    [locale === 'ar' ? 'معدل التحصيل' : 'Collection Rate', `${data.summary.collectionRate}%`],
    [locale === 'ar' ? 'إجمالي المدفوعات' : 'Total Payments', data.summary.totalPayments],
    [locale === 'ar' ? 'إجمالي الطلاب' : 'Total Students', data.summary.totalStudents],
    [locale === 'ar' ? 'متوسط الإيرادات لكل طالب' : 'Average Revenue Per Student', formatCurrency(data.summary.averageRevenuePerStudent)]
  ]

  csvContent += summaryEntries.map(([key, value]) => `${escapeCSV(key)},${escapeCSV(value)}`).join('\n')
  csvContent += '\n\n'

  // Monthly revenue section
  csvContent += locale === 'ar' ? 'الإيرادات الشهرية\n' : 'Monthly Revenue\n'
  csvContent += locale === 'ar' ? 
    'الشهر,الإيرادات,عدد المدفوعات,التسجيلات,الإيرادات المتوقعة\n' :
    'Month,Revenue,Payment Count,Enrollments,Expected Revenue\n'

  csvContent += data.monthlyRevenue.map((month: any) => [
    escapeCSV(locale === 'ar' ? month.monthNameAr : month.monthName),
    escapeCSV(formatCurrency(month.revenue)),
    escapeCSV(month.paymentCount),
    escapeCSV(month.enrollmentCount),
    escapeCSV(formatCurrency(month.expectedRevenue))
  ].join(',')).join('\n')
  csvContent += '\n\n'

  // Payment status summary
  csvContent += locale === 'ar' ? 'ملخص حالة المدفوعات\n' : 'Payment Status Summary\n'
  csvContent += locale === 'ar' ? 'الحالة,العدد,المبلغ,النسبة المئوية\n' : 'Status,Count,Amount,Percentage\n'

  csvContent += data.paymentStatusSummary.map((status: any) => [
    escapeCSV(status.status),
    escapeCSV(status.count),
    escapeCSV(formatCurrency(status.amount)),
    escapeCSV(`${status.percentage.toFixed(1)}%`)
  ].join(',')).join('\n')
  csvContent += '\n\n'

  // Course revenue analysis
  csvContent += locale === 'ar' ? 'تحليل إيرادات الدورات\n' : 'Course Revenue Analysis\n'
  csvContent += locale === 'ar' ? 
    'اسم الدورة,الرسوم,التسجيلات,الإيرادات المتوقعة,الإيرادات الفعلية,معدل التحصيل\n' :
    'Course Name,Fees,Enrollments,Expected Revenue,Actual Revenue,Collection Rate\n'

  csvContent += data.courseRevenue.map((course: any) => [
    escapeCSV(locale === 'ar' ? course.nameAr : course.name),
    escapeCSV(formatCurrency(course.fees)),
    escapeCSV(course.enrollments),
    escapeCSV(formatCurrency(course.expectedRevenue)),
    escapeCSV(formatCurrency(course.actualRevenue)),
    escapeCSV(`${course.collectionRate.toFixed(1)}%`)
  ].join(',')).join('\n')

  return csvContent
}

async function generateFinancialPDF(data: any, locale: string) {
  const isArabic = locale === 'ar'
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'SAR'
    }).format(amount)
  }

  const htmlContent = `
<!DOCTYPE html>
<html dir="${isArabic ? 'rtl' : 'ltr'}" lang="${locale}">
<head>
    <meta charset="UTF-8">
    <title>${isArabic ? 'التقرير المالي' : 'Financial Report'}</title>
    <style>
        body { 
          font-family: ${isArabic ? '"Noto Sans Arabic", Arial' : 'Arial'}, sans-serif; 
          margin: 20px; 
          direction: ${isArabic ? 'rtl' : 'ltr'};
          line-height: 1.6;
        }
        .header { 
          text-align: center; 
          margin-bottom: 30px; 
          border-bottom: 2px solid #2563eb; 
          padding-bottom: 20px; 
        }
        .header h1 {
          color: #2563eb;
          margin: 0 0 10px 0;
          font-size: 2.5em;
        }
        .summary { 
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          padding: 20px; 
          border-radius: 8px; 
          margin-bottom: 30px; 
          border: 1px solid #cbd5e1;
        }
        .summary h3 { 
          margin-top: 0; 
          color: #1e40af;
          font-size: 1.5em;
        }
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 15px;
          margin-top: 15px;
        }
        .summary-item { 
          background: white;
          padding: 15px;
          border-radius: 6px;
          border-left: 4px solid #2563eb;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .summary-item strong {
          display: block;
          color: #374151;
          font-size: 0.9em;
          margin-bottom: 5px;
        }
        .summary-item .value {
          font-size: 1.2em;
          font-weight: bold;
          color: #2563eb;
        }
        .section {
          margin: 30px 0;
          background: white;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .section-header {
          background: #2563eb;
          color: white;
          padding: 15px 20px;
          font-weight: bold;
          font-size: 1.2em;
        }
        .section-content {
          padding: 20px;
        }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-top: 10px; 
        }
        th, td { 
          border: 1px solid #e5e7eb; 
          padding: 12px 8px; 
          text-align: ${isArabic ? 'right' : 'left'}; 
        }
        th { 
          background-color: #f9fafb; 
          font-weight: bold;
          color: #374151;
        }
        tr:nth-child(even) {
          background-color: #f9fafb;
        }
        .footer { 
          margin-top: 40px; 
          text-align: center; 
          font-size: 12px; 
          color: #6b7280; 
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }
        .chart-placeholder {
          background: #f3f4f6;
          height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #6b7280;
          border-radius: 4px;
          margin: 15px 0;
        }
        .metric-highlight {
          color: #059669;
          font-weight: bold;
        }
        .metric-warning {
          color: #dc2626;
          font-weight: bold;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>${isArabic ? 'التقرير المالي الشامل' : 'Comprehensive Financial Report'}</h1>
        <p>${isArabic ? 'تاريخ الإنتاج' : 'Generated on'}: ${new Date(data.generatedAt).toLocaleDateString(isArabic ? 'ar-SA' : 'en-US')}</p>
        <p>${isArabic ? 'الفترة' : 'Period'}: ${new Date(data.summary.startDate).toLocaleDateString(isArabic ? 'ar-SA' : 'en-US')} - ${new Date(data.summary.endDate).toLocaleDateString(isArabic ? 'ar-SA' : 'en-US')}</p>
    </div>
    
    <div class="summary">
        <h3>${isArabic ? 'الملخص التنفيذي' : 'Executive Summary'}</h3>
        <div class="summary-grid">
            <div class="summary-item">
                <strong>${isArabic ? 'إجمالي الإيرادات' : 'Total Revenue'}</strong>
                <div class="value metric-highlight">${formatCurrency(data.summary.totalRevenue)}</div>
            </div>
            <div class="summary-item">
                <strong>${isArabic ? 'معدل التحصيل' : 'Collection Rate'}</strong>
                <div class="value ${data.summary.collectionRate > 80 ? 'metric-highlight' : 'metric-warning'}">${data.summary.collectionRate.toFixed(1)}%</div>
            </div>
            <div class="summary-item">
                <strong>${isArabic ? 'المبلغ المعلق' : 'Pending Amount'}</strong>
                <div class="value">${formatCurrency(data.summary.pendingAmount)}</div>
            </div>
            <div class="summary-item">
                <strong>${isArabic ? 'إجمالي المدفوعات' : 'Total Payments'}</strong>
                <div class="value">${data.summary.totalPayments}</div>
            </div>
            <div class="summary-item">
                <strong>${isArabic ? 'متوسط الإيرادات لكل طالب' : 'Avg Revenue Per Student'}</strong>
                <div class="value">${formatCurrency(data.summary.averageRevenuePerStudent)}</div>
            </div>
            <div class="summary-item">
                <strong>${isArabic ? 'المبلغ المستحق' : 'Outstanding Amount'}</strong>
                <div class="value ${data.summary.totalOutstandingAmount > 0 ? 'metric-warning' : 'metric-highlight'}">${formatCurrency(data.summary.totalOutstandingAmount)}</div>
            </div>
        </div>
    </div>

    <div class="section">
        <div class="section-header">${isArabic ? 'ملخص حالة المدفوعات' : 'Payment Status Summary'}</div>
        <div class="section-content">
            <table>
                <thead>
                    <tr>
                        <th>${isArabic ? 'الحالة' : 'Status'}</th>
                        <th>${isArabic ? 'العدد' : 'Count'}</th>
                        <th>${isArabic ? 'المبلغ' : 'Amount'}</th>
                        <th>${isArabic ? 'النسبة المئوية' : 'Percentage'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.paymentStatusSummary.map((status: any) => `
                        <tr>
                            <td>${status.status}</td>
                            <td>${status.count}</td>
                            <td>${formatCurrency(status.amount)}</td>
                            <td>${status.percentage.toFixed(1)}%</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    </div>

    <div class="section">
        <div class="section-header">${isArabic ? 'تحليل الإيرادات الشهرية' : 'Monthly Revenue Analysis'}</div>
        <div class="section-content">
            <div class="chart-placeholder">
                ${isArabic ? 'مخطط الإيرادات الشهرية (متاح في النسخة التفاعلية)' : 'Monthly Revenue Chart (Available in Interactive Version)'}
            </div>
            <table>
                <thead>
                    <tr>
                        <th>${isArabic ? 'الشهر' : 'Month'}</th>
                        <th>${isArabic ? 'الإيرادات' : 'Revenue'}</th>
                        <th>${isArabic ? 'المدفوعات' : 'Payments'}</th>
                        <th>${isArabic ? 'التسجيلات' : 'Enrollments'}</th>
                        <th>${isArabic ? 'الإيرادات المتوقعة' : 'Expected Revenue'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.monthlyRevenue.filter((m: any) => m.revenue > 0 || m.enrollmentCount > 0).map((month: any) => `
                        <tr>
                            <td>${isArabic ? month.monthNameAr : month.monthName}</td>
                            <td>${formatCurrency(month.revenue)}</td>
                            <td>${month.paymentCount}</td>
                            <td>${month.enrollmentCount}</td>
                            <td>${formatCurrency(month.expectedRevenue)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    </div>

    <div class="section">
        <div class="section-header">${isArabic ? 'تحليل إيرادات الدورات' : 'Course Revenue Analysis'}</div>
        <div class="section-content">
            <table>
                <thead>
                    <tr>
                        <th>${isArabic ? 'اسم الدورة' : 'Course Name'}</th>
                        <th>${isArabic ? 'التسجيلات' : 'Enrollments'}</th>
                        <th>${isArabic ? 'الإيرادات المتوقعة' : 'Expected Revenue'}</th>
                        <th>${isArabic ? 'الإيرادات الفعلية' : 'Actual Revenue'}</th>
                        <th>${isArabic ? 'معدل التحصيل' : 'Collection Rate'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.courseRevenue.slice(0, 15).map((course: any) => `
                        <tr>
                            <td>${isArabic ? course.nameAr : course.name}</td>
                            <td>${course.enrollments}</td>
                            <td>${formatCurrency(course.expectedRevenue)}</td>
                            <td>${formatCurrency(course.actualRevenue)}</td>
                            <td class="${course.collectionRate > 80 ? 'metric-highlight' : course.collectionRate < 50 ? 'metric-warning' : ''}">${course.collectionRate.toFixed(1)}%</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            ${data.courseRevenue.length > 15 ? `
                <p style="margin-top: 15px; color: #6b7280; font-style: italic;">
                    ${isArabic ? `عرض 15 من أصل ${data.courseRevenue.length} دورة` : `Showing 15 of ${data.courseRevenue.length} courses`}
                </p>
            ` : ''}
        </div>
    </div>

    ${data.outstandingAmounts.length > 0 ? `
    <div class="section">
        <div class="section-header">${isArabic ? 'المبالغ المستحقة' : 'Outstanding Amounts'}</div>
        <div class="section-content">
            <table>
                <thead>
                    <tr>
                        <th>${isArabic ? 'اسم الطالب' : 'Student Name'}</th>
                        <th>${isArabic ? 'حالة الرسوم' : 'Fee Status'}</th>
                        <th>${isArabic ? 'المبلغ المستحق' : 'Outstanding'}</th>
                        <th>${isArabic ? 'أيام التأخير' : 'Days Overdue'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.outstandingAmounts.slice(0, 20).map((item: any) => `
                        <tr>
                            <td>${item.studentName}</td>
                            <td><span class="metric-${item.feesStatus === 'OVERDUE' ? 'warning' : item.feesStatus === 'PAID' ? 'highlight' : ''}">${item.feesStatus}</span></td>
                            <td class="metric-warning">${formatCurrency(item.outstanding)}</td>
                            <td>${item.daysOverdue > 0 ? item.daysOverdue : '-'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            ${data.outstandingAmounts.length > 20 ? `
                <p style="margin-top: 15px; color: #6b7280; font-style: italic;">
                    ${isArabic ? `عرض 20 من أصل ${data.outstandingAmounts.length} طالب لديه مستحقات` : `Showing 20 of ${data.outstandingAmounts.length} students with outstanding amounts`}
                </p>
            ` : ''}
        </div>
    </div>
    ` : ''}

    <div class="footer">
        <p>${isArabic ? 'تم إنتاج هذا التقرير بواسطة نظام إدارة المعهد التعليمي - EduDash' : 'This report was generated by EduDash - Educational Institute Management System'}</p>
        <p>${isArabic ? 'لمزيد من التفاصيل والتحليلات التفاعلية، يرجى الرجوع إلى لوحة المعلومات الرئيسية' : 'For more details and interactive analytics, please refer to the main dashboard'}</p>
    </div>
</body>
</html>`

  return Buffer.from(htmlContent, 'utf-8')
}