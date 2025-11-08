import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const studentReportQuerySchema = z.object({
  search: z.string().nullable().optional().transform((val) => val && val.length > 0 ? val : undefined),
  feesStatus: z.string().nullable().optional().transform((val) => {
    if (!val || val === '' || val === 'ALL') return undefined
    if (['PAID', 'PENDING', 'OVERDUE', 'PARTIAL'].includes(val)) return val as 'PAID' | 'PENDING' | 'OVERDUE' | 'PARTIAL'
    return undefined
  }),
  isActive: z.string().nullable().optional().transform((val) => {
    if (!val || val === '') return undefined
    return val === 'true' ? true : val === 'false' ? false : undefined
  }),
  ageRange: z.string().nullable().optional().transform((val) => val && val.length > 0 ? val : undefined),
  enrollmentStatus: z.string().nullable().optional().transform((val) => val && val.length > 0 ? val : undefined),
  startDate: z.string().nullable().optional().transform((val) => val && val.length > 0 ? val : undefined),
  endDate: z.string().nullable().optional().transform((val) => val && val.length > 0 ? val : undefined),
  format: z.string().nullable().default('json').transform((val) => {
    if (val && ['json', 'csv', 'pdf'].includes(val)) return val as 'json' | 'csv' | 'pdf'
    return 'json'
  }),
  locale: z.string().nullable().default('en').transform((val) => {
    if (val && ['en', 'ar'].includes(val)) return val as 'en' | 'ar'
    return 'en'
  }),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const rawParams = {
      search: searchParams.get('search'),
      feesStatus: searchParams.get('feesStatus'),
      isActive: searchParams.get('isActive'),
      ageRange: searchParams.get('ageRange'),
      enrollmentStatus: searchParams.get('enrollmentStatus'),
      startDate: searchParams.get('startDate'),
      endDate: searchParams.get('endDate'),
      format: searchParams.get('format') || 'json',
      locale: searchParams.get('locale') || 'en',
    }
    
    console.log('Raw params received:', rawParams)
    
    const query = studentReportQuerySchema.parse(rawParams)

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
                          user.permissions.some(p => p.name === 'reports.read')

    if (!canViewReports) {
      return NextResponse.json({ 
        error: 'Insufficient permissions to generate student reports' 
      }, { status: 403 })
    }

    // Generate student report data
    const reportData = await generateStudentReport(query)

    // Return data based on format
    if (query.format === 'json') {
      return NextResponse.json(reportData)
    }

    // For CSV and PDF, generate and return files
    if (query.format === 'csv') {
      const csv = await generateStudentCSV(reportData, query.locale)
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="students_detailed_report.csv"`,
        },
      })
    }

    if (query.format === 'pdf') {
      const pdfBuffer = await generateStudentPDF(reportData, query.locale)
      return new NextResponse(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="students_detailed_report.pdf"`,
        },
      })
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Zod validation error:', error.issues)
      return NextResponse.json({ 
        error: 'Invalid parameters', 
        details: error.issues 
      }, { status: 400 })
    }
    
    console.error('Error generating student report:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function generateStudentReport(query: any) {
  // Build where clause for filtering
  const whereClause: any = {}

  // Search filter (name, email, phone)
  if (query.search) {
    whereClause.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { phone: { contains: query.search, mode: 'insensitive' } }
    ]
  }

  // Fees status filter
  if (query.feesStatus) {
    whereClause.feesStatus = query.feesStatus
  }

  // Active status filter
  if (query.isActive !== undefined) {
    whereClause.isActive = query.isActive
  }

  // Date range filter (for created date)
  if (query.startDate) {
    whereClause.createdAt = { gte: new Date(query.startDate) }
  }
  if (query.endDate) {
    whereClause.createdAt = { 
      ...whereClause.createdAt, 
      lte: new Date(query.endDate) 
    }
  }

  // Fetch students with all related data
  const students = await prisma.student.findMany({
    where: whereClause,
    include: {
      enrollments: {
        include: {
          course: {
            include: {
              teacher: true
            }
          }
        }
      },
      payments: {
        orderBy: {
          paymentDate: 'desc'
        }
      },
      documents: true
    },
    orderBy: { name: 'asc' }
  })

  // Apply age range filter if specified (done in memory since it's calculated)
  let filteredStudents = students
  if (query.ageRange) {
    filteredStudents = students.filter(student => {
      const age = calculateAge(student.dateOfBirth)
      switch (query.ageRange) {
        case '18-25': return age >= 18 && age <= 25
        case '26-35': return age >= 26 && age <= 35
        case '36-45': return age >= 36 && age <= 45
        case '46-55': return age >= 46 && age <= 55
        case '55+': return age > 55
        default: return true
      }
    })
  }

  // Calculate comprehensive statistics
  const totalStudents = filteredStudents.length
  const activeStudents = filteredStudents.filter(s => s.isActive).length
  const inactiveStudents = filteredStudents.filter(s => !s.isActive).length

  // Fees status distribution
  const feesStatusDistribution = {
    paid: filteredStudents.filter(s => s.feesStatus === 'PAID').length,
    pending: filteredStudents.filter(s => s.feesStatus === 'PENDING').length,
    overdue: filteredStudents.filter(s => s.feesStatus === 'OVERDUE').length,
    partial: filteredStudents.filter(s => s.feesStatus === 'PARTIAL').length,
  }

  // Age distribution
  const ageDistribution = {
    '18-25': 0,
    '26-35': 0,
    '36-45': 0,
    '46-55': 0,
    '55+': 0
  }

  filteredStudents.forEach(student => {
    const age = calculateAge(student.dateOfBirth)
    if (age >= 18 && age <= 25) ageDistribution['18-25']++
    else if (age >= 26 && age <= 35) ageDistribution['26-35']++
    else if (age >= 36 && age <= 45) ageDistribution['36-45']++
    else if (age >= 46 && age <= 55) ageDistribution['46-55']++
    else if (age > 55) ageDistribution['55+']++
  })

  // Enrollment trends (last 6 months)
  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

  const enrollmentTrends = await prisma.enrollment.groupBy({
    by: ['enrollmentDate'],
    where: {
      enrollmentDate: {
        gte: sixMonthsAgo
      }
    },
    _count: {
      id: true
    }
  })

  // Additional metrics
  const totalEnrollments = filteredStudents.reduce((sum, student) => sum + student.enrollments.length, 0)
  const totalPayments = filteredStudents.reduce((sum, student) => sum + student.payments.length, 0)
  const totalPaymentAmount = filteredStudents.reduce((sum, student) => 
    sum + student.payments.reduce((paymentSum, payment) => paymentSum + payment.amount, 0), 0
  )

  // Course enrollment distribution
  const courseEnrollmentStats = await prisma.course.findMany({
    include: {
      enrollments: {
        where: {
          studentId: {
            in: filteredStudents.map(s => s.id)
          }
        }
      }
    }
  })

  const popularCourses = courseEnrollmentStats
    .map(course => ({
      courseName: course.name,
      enrollmentCount: course.enrollments.length
    }))
    .sort((a, b) => b.enrollmentCount - a.enrollmentCount)
    .slice(0, 5)

  return {
    type: 'students',
    summary: {
      totalStudents,
      activeStudents,
      inactiveStudents,
      feesStatusDistribution,
      ageDistribution,
      enrollmentTrends,
      totalEnrollments,
      totalPayments,
      totalPaymentAmount,
      averageAge: totalStudents > 0 ? 
        filteredStudents.reduce((sum, student) => sum + calculateAge(student.dateOfBirth), 0) / totalStudents : 0,
      popularCourses
    },
    data: filteredStudents.map(student => ({
      ...student,
      age: calculateAge(student.dateOfBirth),
      totalPayments: student.payments.reduce((sum, payment) => sum + payment.amount, 0),
      activeEnrollments: student.enrollments.filter(e => e.status === 'ACTIVE').length,
      completedEnrollments: student.enrollments.filter(e => e.status === 'COMPLETED').length,
      lastPaymentDate: student.payments.length > 0 ? student.payments[0].paymentDate : null
    })),
    generatedAt: new Date().toISOString()
  }
}

function calculateAge(dateOfBirth: Date | null): number {
  if (!dateOfBirth) return 0
  
  const today = new Date()
  const birthDate = new Date(dateOfBirth)
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  
  return age
}

async function generateStudentCSV(data: any, locale: string) {
  const records = data.data
  if (!records || records.length === 0) {
    return 'No student data available'
  }

  const escapeCSV = (value: any): string => {
    if (value === null || value === undefined) return ''
    const str = String(value)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const headers = [
    'ID', 'Name', 'Email', 'Phone', 'Age', 'Date of Birth', 'Address', 
    'Emergency Contact', 'Fees Status', 'Active Status', 'Total Enrollments', 
    'Active Enrollments', 'Completed Enrollments', 'Total Payments', 
    'Last Payment Date', 'Created At'
  ]

  let csvContent = headers.join(',') + '\n'
  
  csvContent += records.map((student: any) => [
    escapeCSV(student.id),
    escapeCSV(student.name),
    escapeCSV(student.email),
    escapeCSV(student.phone),
    escapeCSV(student.age),
    escapeCSV(student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US') : ''),
    escapeCSV(student.address),
    escapeCSV(student.emergencyContact),
    escapeCSV(student.feesStatus),
    escapeCSV(student.isActive ? 'Active' : 'Inactive'),
    escapeCSV(student.enrollments?.length || 0),
    escapeCSV(student.activeEnrollments || 0),
    escapeCSV(student.completedEnrollments || 0),
    escapeCSV(student.totalPayments || 0),
    escapeCSV(student.lastPaymentDate ? new Date(student.lastPaymentDate).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US') : ''),
    escapeCSV(new Date(student.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US'))
  ].join(',')).join('\n')

  return csvContent
}

async function generateStudentPDF(data: any, locale: string) {
  const reportTitle = locale === 'ar' ? 'تقرير الطلاب المفصل' : 'Detailed Students Report'
  const generatedDate = new Date(data.generatedAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US')
  
  const htmlContent = `
<!DOCTYPE html>
<html dir="${locale === 'ar' ? 'rtl' : 'ltr'}" lang="${locale}">
<head>
    <meta charset="UTF-8">
    <title>${reportTitle}</title>
    <style>
        body { 
          font-family: Arial, sans-serif; 
          margin: 20px; 
          direction: ${locale === 'ar' ? 'rtl' : 'ltr'};
        }
        .header { 
          text-align: center; 
          margin-bottom: 30px; 
          border-bottom: 2px solid #333; 
          padding-bottom: 10px; 
        }
        .summary { 
          background: #f5f5f5; 
          padding: 15px; 
          border-radius: 5px; 
          margin-bottom: 20px; 
        }
        .summary h3 { 
          margin-top: 0; 
        }
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin: 15px 0;
        }
        .summary-item { 
          background: white;
          padding: 10px;
          border-radius: 5px;
          border: 1px solid #ddd;
        }
        .summary-item .label {
          font-size: 12px;
          color: #666;
          margin-bottom: 5px;
        }
        .summary-item .value {
          font-size: 18px;
          font-weight: bold;
          color: #333;
        }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-top: 20px; 
          font-size: 12px;
        }
        th, td { 
          border: 1px solid #ddd; 
          padding: 6px; 
          text-align: ${locale === 'ar' ? 'right' : 'left'}; 
        }
        th { 
          background-color: #f2f2f2; 
          font-weight: bold; 
        }
        .footer { 
          margin-top: 30px; 
          text-align: center; 
          font-size: 12px; 
          color: #666; 
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>${reportTitle}</h1>
        <p>${locale === 'ar' ? 'تاريخ الإنتاج' : 'Generated on'}: ${generatedDate}</p>
        <p>${locale === 'ar' ? 'إجمالي الطلاب' : 'Total Students'}: ${data.data?.length || 0}</p>
    </div>
    
    <div class="summary">
        <h3>${locale === 'ar' ? 'ملخص الإحصائيات' : 'Summary Statistics'}</h3>
        <div class="summary-grid">
            <div class="summary-item">
                <div class="label">${locale === 'ar' ? 'إجمالي الطلاب' : 'Total Students'}</div>
                <div class="value">${data.summary.totalStudents}</div>
            </div>
            <div class="summary-item">
                <div class="label">${locale === 'ar' ? 'الطلاب النشطون' : 'Active Students'}</div>
                <div class="value">${data.summary.activeStudents}</div>
            </div>
            <div class="summary-item">
                <div class="label">${locale === 'ar' ? 'الطلاب غير النشطون' : 'Inactive Students'}</div>
                <div class="value">${data.summary.inactiveStudents}</div>
            </div>
            <div class="summary-item">
                <div class="label">${locale === 'ar' ? 'متوسط العمر' : 'Average Age'}</div>
                <div class="value">${Math.round(data.summary.averageAge)} ${locale === 'ar' ? 'سنة' : 'years'}</div>
            </div>
        </div>
        
        <h4>${locale === 'ar' ? 'توزيع حالة الرسوم' : 'Fees Status Distribution'}</h4>
        <div class="summary-grid">
            ${Object.entries(data.summary.feesStatusDistribution).map(([status, count]) => `
            <div class="summary-item">
                <div class="label">${status}</div>
                <div class="value">${count}</div>
            </div>
            `).join('')}
        </div>
    </div>
    
    ${data.data?.length > 0 ? `
    <h3>${locale === 'ar' ? 'تفاصيل الطلاب (أول 20 طالب)' : 'Student Details (First 20 Students)'}</h3>
    <table>
        <thead>
            <tr>
                <th>${locale === 'ar' ? 'الاسم' : 'Name'}</th>
                <th>${locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}</th>
                <th>${locale === 'ar' ? 'الهاتف' : 'Phone'}</th>
                <th>${locale === 'ar' ? 'العمر' : 'Age'}</th>
                <th>${locale === 'ar' ? 'حالة الرسوم' : 'Fees Status'}</th>
                <th>${locale === 'ar' ? 'الحالة' : 'Status'}</th>
                <th>${locale === 'ar' ? 'التسجيلات' : 'Enrollments'}</th>
            </tr>
        </thead>
        <tbody>
            ${data.data.slice(0, 20).map((student: any) => `
            <tr>
                <td>${student.name || '-'}</td>
                <td>${student.email || '-'}</td>
                <td>${student.phone || '-'}</td>
                <td>${student.age || '-'}</td>
                <td>${student.feesStatus || '-'}</td>
                <td>${student.isActive ? (locale === 'ar' ? 'نشط' : 'Active') : (locale === 'ar' ? 'غير نشط' : 'Inactive')}</td>
                <td>${student.enrollments?.length || 0}</td>
            </tr>
            `).join('')}
        </tbody>
    </table>
    ` : `<p>${locale === 'ar' ? 'لا توجد بيانات طلاب متاحة' : 'No student data available'}</p>`}
    
    <div class="footer">
        <p>${locale === 'ar' ? 'تم إنتاج هذا التقرير بواسطة نظام إدارة المعهد التعليمي' : 'This report was generated by the Educational Institute Management System'}</p>
    </div>
</body>
</html>`

  return Buffer.from(htmlContent, 'utf-8')
}