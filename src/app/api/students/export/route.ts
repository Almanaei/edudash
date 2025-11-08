import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

// GET /api/students/export - Export students to CSV
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permissions
    if (session.user.role !== 'ADMIN' && session.user.role !== 'STAFF') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const studentIds = searchParams.get('ids')?.split(',').filter(Boolean)
    const format = searchParams.get('format') || 'csv'

    // Build query
    const whereClause = studentIds?.length ? { id: { in: studentIds } } : {}

    // Fetch students with related data
    const students = await prisma.student.findMany({
      where: whereClause,
      include: {
        enrollments: {
          include: {
            course: {
              select: {
                name: true,
                nameAr: true,
                courseCode: true,
              }
            }
          }
        },
        payments: {
          select: {
            amount: true,
            paymentDate: true,
            status: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    if (format === 'json') {
      return NextResponse.json({
        success: true,
        data: students,
        count: students.length,
        exportedAt: new Date().toISOString()
      })
    }

    // Generate CSV
    const headers = [
      'Student ID',
      'Name',
      'Name (Arabic)',
      'Email',
      'Phone',
      'Date of Birth',
      'Address',
      'Address (Arabic)',
      'Nationality',
      'Nationality (Arabic)',
      'Guardian Name',
      'Guardian Phone',
      'Guardian Email',
      'Fees Status',
      'Status',
      'Enrolled Courses',
      'Total Payments',
      'Last Payment',
      'Registration Date',
      'Notes',
      'Notes (Arabic)'
    ]

    const csvRows = [headers.join(',')]

    students.forEach(student => {
      const totalPayments = student.payments.reduce((sum, payment) => sum + payment.amount, 0)
      const lastPayment = student.payments.length > 0 
        ? new Date(Math.max(...student.payments.map(p => new Date(p.paymentDate).getTime()))).toISOString().split('T')[0]
        : ''
      
      const enrolledCourses = student.enrollments.map(e => e.course.name).join('; ')
      
      const row = [
        `"${student.studentId || ''}"`,
        `"${student.name || ''}"`,
        `"${student.nameAr || ''}"`,
        `"${student.email || ''}"`,
        `"${student.phone || ''}"`,
        student.dateOfBirth ? `"${student.dateOfBirth.toISOString().split('T')[0]}"` : '""',
        `"${student.address || ''}"`,
        `"${student.addressAr || ''}"`,
        `"${student.nationality || ''}"`,
        `"${student.nationalityAr || ''}"`,
        `"${student.guardianName || ''}"`,
        `"${student.guardianPhone || ''}"`,
        `"${student.guardianEmail || ''}"`,
        `"${student.feesStatus || ''}"`,
        `"${student.isActive ? 'Active' : 'Inactive'}"`,
        `"${enrolledCourses}"`,
        `"${totalPayments}"`,
        `"${lastPayment}"`,
        `"${student.createdAt.toISOString().split('T')[0]}"`,
        `"${student.notes || ''}"`,
        `"${student.notesAr || ''}"`,
      ]
      csvRows.push(row.join(','))
    })

    const csvContent = csvRows.join('\n')
    const timestamp = new Date().toISOString().split('T')[0]
    const filename = studentIds?.length 
      ? `students_selected_${timestamp}.csv`
      : `students_all_${timestamp}.csv`

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    })

  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json(
      { error: 'Failed to export students' },
      { status: 500 }
    )
  }
}

// POST /api/students/export - Export specific students
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permissions
    if (session.user.role !== 'ADMIN' && session.user.role !== 'STAFF') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { studentIds, format = 'csv' } = await request.json()

    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json({ error: 'Student IDs are required' }, { status: 400 })
    }

    // Build query for selected students
    const whereClause = { id: { in: studentIds } }

    // Fetch students with related data
    const students = await prisma.student.findMany({
      where: whereClause,
      include: {
        enrollments: {
          include: {
            course: {
              select: {
                name: true,
                nameAr: true,
                courseCode: true,
              }
            }
          }
        },
        payments: {
          select: {
            amount: true,
            paymentDate: true,
            status: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    if (format === 'json') {
      return NextResponse.json({
        success: true,
        data: students,
        count: students.length,
        exportedAt: new Date().toISOString()
      })
    }

    // Generate CSV for selected students
    const headers = [
      'Student ID',
      'Name',
      'Name (Arabic)',
      'Email',
      'Phone',
      'Date of Birth',
      'Address',
      'Address (Arabic)',
      'Nationality',
      'Nationality (Arabic)',
      'Guardian Name',
      'Guardian Phone',
      'Guardian Email',
      'Fees Status',
      'Status',
      'Enrolled Courses',
      'Total Payments',
      'Last Payment',
      'Registration Date',
      'Notes',
      'Notes (Arabic)'
    ]

    const csvRows = [headers.join(',')]

    students.forEach(student => {
      const totalPayments = student.payments.reduce((sum, payment) => sum + payment.amount, 0)
      const lastPayment = student.payments.length > 0 
        ? new Date(Math.max(...student.payments.map(p => new Date(p.paymentDate).getTime()))).toISOString().split('T')[0]
        : ''
      
      const enrolledCourses = student.enrollments.map(e => e.course.name).join('; ')
      
      const row = [
        `"${student.studentId || ''}"`,
        `"${student.name || ''}"`,
        `"${student.nameAr || ''}"`,
        `"${student.email || ''}"`,
        `"${student.phone || ''}"`,
        student.dateOfBirth ? `"${student.dateOfBirth.toISOString().split('T')[0]}"` : '""',
        `"${student.address || ''}"`,
        `"${student.addressAr || ''}"`,
        `"${student.nationality || ''}"`,
        `"${student.nationalityAr || ''}"`,
        `"${student.guardianName || ''}"`,
        `"${student.guardianPhone || ''}"`,
        `"${student.guardianEmail || ''}"`,
        `"${student.feesStatus || ''}"`,
        `"${student.isActive ? 'Active' : 'Inactive'}"`,
        `"${enrolledCourses}"`,
        `"${totalPayments}"`,
        `"${lastPayment}"`,
        `"${student.createdAt.toISOString().split('T')[0]}"`,
        `"${student.notes || ''}"`,
        `"${student.notesAr || ''}"`,
      ]
      csvRows.push(row.join(','))
    })

    const csvContent = csvRows.join('\n')
    const timestamp = new Date().toISOString().split('T')[0]
    const filename = `students_selected_${timestamp}.csv`

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    })

  } catch (error) {
    console.error('Export POST error:', error)
    return NextResponse.json(
      { error: 'Failed to export students' },
      { status: 500 }
    )
  }
}