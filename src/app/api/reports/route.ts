import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const reportQuerySchema = z.object({
  type: z.enum(['enrollments', 'payments', 'students', 'teachers', 'courses']),
  format: z.enum(['json', 'csv', 'pdf']).default('json'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  courseId: z.string().optional(),
  studentId: z.string().optional(),
  teacherId: z.string().optional(),
  locale: z.enum(['en', 'ar']).default('en'),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const query = reportQuerySchema.parse({
      type: searchParams.get('type'),
      format: searchParams.get('format') || 'json',
      startDate: searchParams.get('startDate'),
      endDate: searchParams.get('endDate'),
      courseId: searchParams.get('courseId'),
      studentId: searchParams.get('studentId'),
      teacherId: searchParams.get('teacherId'),
      locale: searchParams.get('locale') || 'en',
    })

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
                          user.permissions.some(p => p.name === 'VIEW_REPORTS')

    if (!canViewReports) {
      return NextResponse.json({ 
        error: 'Insufficient permissions to generate reports' 
      }, { status: 403 })
    }

    // Generate report data based on type
     
    let reportData: any

    switch (query.type) {
      case 'enrollments':
        reportData = await generateEnrollmentsReport(query)
        break
      case 'payments':
        reportData = await generatePaymentsReport(query)
        break
      case 'students':
        reportData = await generateStudentsReport(query)
        break
      case 'teachers':
        reportData = await generateTeachersReport(query)
        break
      case 'courses':
        reportData = await generateCoursesReport(query)
        break
      default:
        return NextResponse.json({ error: 'Invalid report type' }, { status: 400 })
    }

    // Return data based on format
    if (query.format === 'json') {
      return NextResponse.json(reportData)
    }

    // For CSV and PDF, we'll need to process the data
    if (query.format === 'csv') {
      const csv = await generateCSV(reportData, query.type, query.locale)
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${query.type}_report.csv"`,
        },
      })
    }

    if (query.format === 'pdf') {
      const pdfBuffer = await generatePDF(reportData, query.type, query.locale)
      return new NextResponse(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${query.type}_report.pdf"`,
        },
      })
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 })
    }
    
    console.error('Error generating report:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

 
async function generateEnrollmentsReport(query: any) {
   
  const whereClause: any = {}
  
  if (query.startDate) {
    whereClause.enrollmentDate = { gte: new Date(query.startDate) }
  }
  if (query.endDate) {
    whereClause.enrollmentDate = { ...whereClause.enrollmentDate, lte: new Date(query.endDate) }
  }
  if (query.courseId) {
    whereClause.courseId = query.courseId
  }
  if (query.studentId) {
    whereClause.studentId = query.studentId
  }

  const enrollments = await prisma.enrollment.findMany({
    where: whereClause,
    include: {
      student: true,
      course: {
        include: {
          teacher: true
        }
      }
    },
    orderBy: { enrollmentDate: 'desc' }
  })

  // Calculate statistics
  const totalEnrollments = enrollments.length
  const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE').length
  const completedEnrollments = enrollments.filter(e => e.status === 'COMPLETED').length
  const suspendedEnrollments = enrollments.filter(e => e.status === 'SUSPENDED').length

  const statusDistribution = {
    active: activeEnrollments,
    completed: completedEnrollments,
    suspended: suspendedEnrollments,
    withdrawn: enrollments.filter(e => e.status === 'WITHDRAWN').length,
    transferred: enrollments.filter(e => e.status === 'TRANSFERRED').length,
  }

  return {
    type: 'enrollments',
    summary: {
      totalEnrollments,
      statusDistribution,
      completionRate: totalEnrollments > 0 ? (completedEnrollments / totalEnrollments) * 100 : 0
    },
    data: enrollments,
    generatedAt: new Date().toISOString()
  }
}

 
async function generatePaymentsReport(query: any) {
   
  const whereClause: any = {}
  
  if (query.startDate) {
    whereClause.paymentDate = { gte: new Date(query.startDate) }
  }
  if (query.endDate) {
    whereClause.paymentDate = { ...whereClause.paymentDate, lte: new Date(query.endDate) }
  }
  if (query.studentId) {
    whereClause.studentId = query.studentId
  }

  const payments = await prisma.payment.findMany({
    where: whereClause,
    include: {
      student: true
    },
    orderBy: { paymentDate: 'desc' }
  })

  // Calculate financial statistics
  const totalPayments = payments.length
  const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0)
  const completedPayments = payments.filter(p => p.status === 'COMPLETED')
  const pendingPayments = payments.filter(p => p.status === 'PENDING')
  const failedPayments = payments.filter(p => p.status === 'FAILED')

  const collectionRate = totalPayments > 0 
    ? (completedPayments.length / totalPayments) * 100 
    : 0

  return {
    type: 'payments',
    summary: {
      totalPayments,
      totalAmount,
      completedAmount: completedPayments.reduce((sum, p) => sum + p.amount, 0),
      pendingAmount: pendingPayments.reduce((sum, p) => sum + p.amount, 0),
      failedAmount: failedPayments.reduce((sum, p) => sum + p.amount, 0),
      collectionRate: Math.round(collectionRate * 100) / 100
    },
    data: payments,
    generatedAt: new Date().toISOString()
  }
}

 
async function generateStudentsReport(query: any) {
   
  const whereClause: any = {}
  
  if (query.studentId) {
    whereClause.id = query.studentId
  }

  const students = await prisma.student.findMany({
    where: whereClause,
    include: {
      enrollments: {
        include: {
          course: true
        }
      },
      payments: true,
      documents: true
    },
    orderBy: { name: 'asc' }
  })

  // Calculate statistics
  const totalStudents = students.length
  const activeStudents = students.filter(s => s.isActive).length
  const inactiveStudents = students.filter(s => !s.isActive).length

  const feesStatusDistribution = {
    paid: students.filter(s => s.feesStatus === 'PAID').length,
    pending: students.filter(s => s.feesStatus === 'PENDING').length,
    overdue: students.filter(s => s.feesStatus === 'OVERDUE').length,
    partial: students.filter(s => s.feesStatus === 'PARTIAL').length,
  }

  return {
    type: 'students',
    summary: {
      totalStudents,
      activeStudents,
      inactiveStudents,
      feesStatusDistribution
    },
    data: students,
    generatedAt: new Date().toISOString()
  }
}

 
async function generateTeachersReport(query: any) {
   
  const whereClause: any = {}
  
  if (query.teacherId) {
    whereClause.id = query.teacherId
  }

  const teachers = await prisma.teacher.findMany({
    where: whereClause,
    include: {
      courses: {
        include: {
          enrollments: true
        }
      }
    },
    orderBy: { name: 'asc' }
  })

  // Calculate statistics
  const totalTeachers = teachers.length
  const activeTeachers = teachers.filter(t => t.isActive).length
  const inactiveTeachers = teachers.filter(t => !t.isActive).length

  const specializationDistribution = teachers.reduce((acc, teacher) => {
    const specialization = teacher.specialization || 'Unknown'
    acc[specialization] = (acc[specialization] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return {
    type: 'teachers',
    summary: {
      totalTeachers,
      activeTeachers,
      inactiveTeachers,
      specializationDistribution
    },
    data: teachers,
    generatedAt: new Date().toISOString()
  }
}

 
async function generateCoursesReport(query: any) {
   
  const whereClause: any = {}
  
  if (query.courseId) {
    whereClause.id = query.courseId
  }
  if (query.teacherId) {
    whereClause.teacherId = query.teacherId
  }

  const courses = await prisma.course.findMany({
    where: whereClause,
    include: {
      teacher: true,
      enrollments: {
        include: {
          student: true
        }
      }
    },
    orderBy: { name: 'asc' }
  })

  // Calculate statistics
  const totalCourses = courses.length
  const activeCourses = courses.filter(c => c.isActive).length
  const inactiveCourses = courses.filter(c => !c.isActive).length

  const levelDistribution = {
    beginner: courses.filter(c => c.level === 'BEGINNER').length,
    intermediate: courses.filter(c => c.level === 'INTERMEDIATE').length,
    advanced: courses.filter(c => c.level === 'ADVANCED').length,
  }

  return {
    type: 'courses',
    summary: {
      totalCourses,
      activeCourses,
      inactiveCourses,
      levelDistribution,
      totalEnrollments: courses.reduce((sum, course) => sum + course.enrollments.length, 0)
    },
    data: courses,
    generatedAt: new Date().toISOString()
  }
}

async function generateCSV(data: any, type: string, locale: string) {
  const records = data.data
  if (!records || records.length === 0) {
    return 'No data available'
  }

  // Custom CSV generation based on report type
  let csvContent = ''
  const escapeCSV = (value: any): string => {
    if (value === null || value === undefined) return ''
    const str = String(value)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  switch (type) {
    case 'students': {
      const headers = ['ID', 'Name', 'Email', 'Phone', 'Date of Birth', 'Address', 'Emergency Contact', 'Fees Status', 'Active', 'Created At']
      csvContent = headers.join(',') + '\n'
      csvContent += records.map((student: any) => [
        escapeCSV(student.id),
        escapeCSV(student.name),
        escapeCSV(student.email),
        escapeCSV(student.phone),
        escapeCSV(student.dateOfBirth),
        escapeCSV(student.address),
        escapeCSV(student.emergencyContact),
        escapeCSV(student.feesStatus),
        escapeCSV(student.isActive ? 'Yes' : 'No'),
        escapeCSV(new Date(student.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US'))
      ].join(',')).join('\n')
      break
    }
    case 'teachers': {
      const headers = ['ID', 'Name', 'Email', 'Phone', 'Specialization', 'Experience Years', 'Salary', 'Active', 'Courses Count']
      csvContent = headers.join(',') + '\n'
      csvContent += records.map((teacher: any) => [
        escapeCSV(teacher.id),
        escapeCSV(teacher.name),
        escapeCSV(teacher.email),
        escapeCSV(teacher.phone),
        escapeCSV(teacher.specialization),
        escapeCSV(teacher.experienceYears),
        escapeCSV(teacher.salary),
        escapeCSV(teacher.isActive ? 'Yes' : 'No'),
        escapeCSV(teacher.courses?.length || 0)
      ].join(',')).join('\n')
      break
    }
    case 'courses': {
      const headers = ['ID', 'Name', 'Code', 'Description', 'Level', 'Duration Hours', 'Fees', 'Teacher', 'Active', 'Enrollments Count']
      csvContent = headers.join(',') + '\n'
      csvContent += records.map((course: any) => [
        escapeCSV(course.id),
        escapeCSV(course.name),
        escapeCSV(course.code),
        escapeCSV(course.description),
        escapeCSV(course.level),
        escapeCSV(course.durationHours),
        escapeCSV(course.fees),
        escapeCSV(course.teacher?.name || 'N/A'),
        escapeCSV(course.isActive ? 'Yes' : 'No'),
        escapeCSV(course.enrollments?.length || 0)
      ].join(',')).join('\n')
      break
    }
    case 'enrollments': {
      const headers = ['ID', 'Student', 'Course', 'Status', 'Enrollment Date', 'Completion Date', 'Progress', 'Grade']
      csvContent = headers.join(',') + '\n'
      csvContent += records.map((enrollment: any) => [
        escapeCSV(enrollment.id),
        escapeCSV(enrollment.student?.name || 'N/A'),
        escapeCSV(enrollment.course?.name || 'N/A'),
        escapeCSV(enrollment.status),
        escapeCSV(new Date(enrollment.enrollmentDate).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US')),
        escapeCSV(enrollment.completionDate ? new Date(enrollment.completionDate).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US') : ''),
        escapeCSV(enrollment.progress || ''),
        escapeCSV(enrollment.grade || '')
      ].join(',')).join('\n')
      break
    }
    case 'payments': {
      const headers = ['ID', 'Student', 'Amount', 'Status', 'Payment Date', 'Payment Method', 'Transaction ID', 'Description']
      csvContent = headers.join(',') + '\n'
      csvContent += records.map((payment: any) => [
        escapeCSV(payment.id),
        escapeCSV(payment.student?.name || 'N/A'),
        escapeCSV(payment.amount),
        escapeCSV(payment.status),
        escapeCSV(new Date(payment.paymentDate).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US')),
        escapeCSV(payment.paymentMethod),
        escapeCSV(payment.transactionId || ''),
        escapeCSV(payment.description || '')
      ].join(',')).join('\n')
      break
    }
    default:
      csvContent = 'Unsupported report type for CSV export'
  }

  return csvContent
}

async function generatePDF(data: any, type: string, locale: string) {
  // Create a simple HTML-based PDF content
  const reportTitle = type.charAt(0).toUpperCase() + type.slice(1) + ' Report'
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
        .summary-item { 
          margin: 5px 0; 
        }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-top: 20px; 
        }
        th, td { 
          border: 1px solid #ddd; 
          padding: 8px; 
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
        <p>${locale === 'ar' ? 'إجمالي السجلات' : 'Total Records'}: ${data.data?.length || 0}</p>
    </div>
    
    <div class="summary">
        <h3>${locale === 'ar' ? 'ملخص التقرير' : 'Report Summary'}</h3>
        ${Object.entries(data.summary).map(([key, value]) => 
          `<div class="summary-item"><strong>${key}:</strong> ${
            typeof value === 'object' ? JSON.stringify(value) : value
          }</div>`
        ).join('')}
    </div>
    
    ${data.data?.length > 0 ? `
    <h3>${locale === 'ar' ? 'تفاصيل البيانات (أول 20 سجل)' : 'Data Details (First 20 Records)'}</h3>
    <table>
        <thead>
            <tr>
                ${Object.keys(data.data[0]).slice(0, 6).map(key => 
                  `<th>${key}</th>`
                ).join('')}
            </tr>
        </thead>
        <tbody>
            ${data.data.slice(0, 20).map((record: any) => 
              `<tr>
                ${Object.keys(record).slice(0, 6).map(key => 
                  `<td>${record[key] || '-'}</td>`
                ).join('')}
              </tr>`
            ).join('')}
        </tbody>
    </table>
    ` : `<p>${locale === 'ar' ? 'لا توجد بيانات متاحة' : 'No data available'}</p>`}
    
    <div class="footer">
        <p>${locale === 'ar' ? 'تم إنتاج هذا التقرير بواسطة نظام إدارة المعهد التعليمي' : 'This report was generated by the Educational Institute Management System'}</p>
    </div>
</body>
</html>`

  // For a real implementation, you'd use puppeteer or similar to convert HTML to PDF
  // For now, return the HTML content as a buffer (browsers can print HTML as PDF)
  return Buffer.from(htmlContent, 'utf-8')
}