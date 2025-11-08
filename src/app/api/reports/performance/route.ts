import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const performanceReportQuerySchema = z.object({
  format: z.enum(['json', 'csv', 'pdf']).default('json'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  courseId: z.string().nullable().optional(),
  teacherId: z.string().nullable().optional(),
  studentId: z.string().nullable().optional(),
  period: z.enum(['week', 'month', 'quarter', 'year']).default('month'),
  year: z.coerce.number().default(new Date().getFullYear()),
  gradeFilter: z.enum(['ALL', 'A', 'B', 'C', 'D', 'F']).nullable().optional(),
  statusFilter: z.enum(['ALL', 'ACTIVE', 'COMPLETED', 'SUSPENDED', 'WITHDRAWN']).nullable().optional(),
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
    if (searchParams.has('teacherId')) queryParams.teacherId = searchParams.get('teacherId')
    if (searchParams.has('studentId')) queryParams.studentId = searchParams.get('studentId')
    if (searchParams.has('gradeFilter')) queryParams.gradeFilter = searchParams.get('gradeFilter')
    if (searchParams.has('statusFilter')) queryParams.statusFilter = searchParams.get('statusFilter')

    const query = performanceReportQuerySchema.parse(queryParams)

    // Check permissions
    const user = await prisma.user.findUnique({
      where: { email: session.user.email! },
      include: { permissions: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Build date filter
    const dateFilter: any = {}
    if (query.startDate && query.endDate) {
      dateFilter.enrollmentDate = {
        gte: new Date(query.startDate),
        lte: new Date(query.endDate),
      }
    } else {
      // Default to current year
      const startOfYear = new Date(query.year, 0, 1)
      const endOfYear = new Date(query.year, 11, 31, 23, 59, 59)
      dateFilter.enrollmentDate = {
        gte: startOfYear,
        lte: endOfYear,
      }
    }

    // Build filters
    const whereFilter: any = dateFilter
    if (query.courseId) whereFilter.courseId = query.courseId
    if (query.studentId) whereFilter.studentId = query.studentId
    if (query.statusFilter && query.statusFilter !== 'ALL') whereFilter.status = query.statusFilter
    if (query.gradeFilter && query.gradeFilter !== 'ALL') whereFilter.grade = query.gradeFilter

    // Add teacher filter if specified
    const courseFilter: any = {}
    if (query.teacherId) courseFilter.teacherId = query.teacherId

    // Get all enrollments with related data
    const enrollments = await prisma.enrollment.findMany({
      where: {
        ...whereFilter,
        course: Object.keys(courseFilter).length > 0 ? courseFilter : undefined,
      },
      include: {
        student: true,
        course: {
          include: {
            teacher: true,
          },
        },
      },
      orderBy: {
        enrollmentDate: 'desc',
      },
    })

    // Get performance summary statistics
    const totalEnrollments = enrollments.length
    const completedEnrollments = enrollments.filter(e => e.status === 'COMPLETED').length
    const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE').length
    const completionRate = totalEnrollments > 0 ? (completedEnrollments / totalEnrollments) * 100 : 0

    // Calculate grade distribution
    const gradeDistribution = enrollments
      .filter(e => e.grade)
      .reduce((acc: any, e) => {
        const grade = e.grade!
        acc[grade] = (acc[grade] || 0) + 1
        return acc
      }, {})

    // Calculate course performance
    const coursePerformance = enrollments.reduce((acc: any, enrollment) => {
      const courseId = enrollment.courseId
      const courseName = query.locale === 'ar' ? enrollment.course.nameAr : enrollment.course.name
      
      if (!acc[courseId]) {
        acc[courseId] = {
          courseId,
          courseName,
          totalStudents: 0,
          completedStudents: 0,
          averageGrade: 0,
          completionRate: 0,
          grades: [],
        }
      }
      
      acc[courseId].totalStudents++
      if (enrollment.status === 'COMPLETED') {
        acc[courseId].completedStudents++
      }
      if (enrollment.grade) {
        acc[courseId].grades.push(enrollment.grade)
      }
      
      return acc
    }, {})

    // Calculate completion rates and average grades for courses
    Object.values(coursePerformance).forEach((course: any) => {
      course.completionRate = course.totalStudents > 0 ? 
        (course.completedStudents / course.totalStudents) * 100 : 0
      
      // Calculate numeric average for grades (A=4, B=3, C=2, D=1, F=0)
      if (course.grades.length > 0) {
        const gradeValues = course.grades.map((g: string) => {
          switch (g) {
            case 'A': return 4
            case 'B': return 3
            case 'C': return 2
            case 'D': return 1
            case 'F': return 0
            default: return 0
          }
        })
        course.averageGrade = gradeValues.reduce((sum: number, val: number) => sum + val, 0) / gradeValues.length
      }
    })

    // Calculate teacher performance
    const teacherPerformance = enrollments.reduce((acc: any, enrollment) => {
      const teacher = enrollment.course.teacher
      if (!teacher) return acc
      
      const teacherId = teacher.id
      const teacherName = query.locale === 'ar' ? teacher.nameAr || teacher.name : teacher.name
      
      if (!acc[teacherId]) {
        acc[teacherId] = {
          teacherId,
          teacherName,
          totalStudents: 0,
          completedStudents: 0,
          totalCourses: new Set(),
          completionRate: 0,
          averageGrade: 0,
          grades: [],
        }
      }
      
      acc[teacherId].totalStudents++
      acc[teacherId].totalCourses.add(enrollment.courseId)
      
      if (enrollment.status === 'COMPLETED') {
        acc[teacherId].completedStudents++
      }
      if (enrollment.grade) {
        acc[teacherId].grades.push(enrollment.grade)
      }
      
      return acc
    }, {})

    // Calculate teacher metrics
    Object.values(teacherPerformance).forEach((teacher: any) => {
      teacher.totalCourses = teacher.totalCourses.size
      teacher.completionRate = teacher.totalStudents > 0 ? 
        (teacher.completedStudents / teacher.totalStudents) * 100 : 0
      
      if (teacher.grades.length > 0) {
        const gradeValues = teacher.grades.map((g: string) => {
          switch (g) {
            case 'A': return 4
            case 'B': return 3
            case 'C': return 2
            case 'D': return 1
            case 'F': return 0
            default: return 0
          }
        })
        teacher.averageGrade = gradeValues.reduce((sum: number, val: number) => sum + val, 0) / gradeValues.length
      }
    })

    // Student performance analysis
    const studentPerformance = enrollments.reduce((acc: any, enrollment) => {
      const studentId = enrollment.studentId
      const studentName = enrollment.student.name
      
      if (!acc[studentId]) {
        acc[studentId] = {
          studentId,
          studentName,
          totalCourses: 0,
          completedCourses: 0,
          activeCourses: 0,
          completionRate: 0,
          averageGrade: 0,
          grades: [],
        }
      }
      
      acc[studentId].totalCourses++
      
      if (enrollment.status === 'COMPLETED') {
        acc[studentId].completedCourses++
      } else if (enrollment.status === 'ACTIVE') {
        acc[studentId].activeCourses++
      }
      
      if (enrollment.grade) {
        acc[studentId].grades.push(enrollment.grade)
      }
      
      return acc
    }, {})

    // Calculate student metrics
    Object.values(studentPerformance).forEach((student: any) => {
      student.completionRate = student.totalCourses > 0 ? 
        (student.completedCourses / student.totalCourses) * 100 : 0
      
      if (student.grades.length > 0) {
        const gradeValues = student.grades.map((g: string) => {
          switch (g) {
            case 'A': return 4
            case 'B': return 3
            case 'C': return 2
            case 'D': return 1
            case 'F': return 0
            default: return 0
          }
        })
        student.averageGrade = gradeValues.reduce((sum: number, val: number) => sum + val, 0) / gradeValues.length
      }
    })

    // Time series data for trends
    const timeSeriesData = enrollments.reduce((acc: any, enrollment) => {
      const date = new Date(enrollment.enrollmentDate)
      let key: string

      switch (query.period) {
        case 'week':
          const week = Math.ceil(date.getDate() / 7)
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-W${week}`
          break
        case 'quarter':
          const quarter = Math.ceil((date.getMonth() + 1) / 3)
          key = `${date.getFullYear()}-Q${quarter}`
          break
        case 'year':
          key = `${date.getFullYear()}`
          break
        default: // month
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      }

      if (!acc[key]) {
        acc[key] = {
          period: key,
          enrollments: 0,
          completions: 0,
          averageGrade: 0,
          grades: [],
        }
      }

      acc[key].enrollments++
      if (enrollment.status === 'COMPLETED') {
        acc[key].completions++
      }
      if (enrollment.grade) {
        acc[key].grades.push(enrollment.grade)
      }

      return acc
    }, {})

    // Calculate average grades for time series
    Object.values(timeSeriesData).forEach((period: any) => {
      if (period.grades.length > 0) {
        const gradeValues = period.grades.map((g: string) => {
          switch (g) {
            case 'A': return 4
            case 'B': return 3
            case 'C': return 2
            case 'D': return 1
            case 'F': return 0
            default: return 0
          }
        })
        period.averageGrade = gradeValues.reduce((sum: number, val: number) => sum + val, 0) / gradeValues.length
      }
      delete period.grades // Remove raw grades from response
    })

    const performanceData = {
      summary: {
        totalEnrollments,
        activeEnrollments,
        completedEnrollments,
        completionRate,
        totalStudents: new Set(enrollments.map(e => e.studentId)).size,
        totalCourses: new Set(enrollments.map(e => e.courseId)).size,
        totalTeachers: new Set(enrollments.map(e => e.course.teacher?.id).filter(Boolean)).size,
      },
      gradeDistribution: Object.entries(gradeDistribution).map(([grade, count]) => ({
        grade,
        count: count as number,
        percentage: totalEnrollments > 0 ? ((count as number) / totalEnrollments) * 100 : 0,
      })),
      coursePerformance: Object.values(coursePerformance),
      teacherPerformance: Object.values(teacherPerformance),
      studentPerformance: Object.values(studentPerformance).slice(0, 50), // Limit for performance
      timeSeriesData: Object.values(timeSeriesData).sort((a: any, b: any) => a.period.localeCompare(b.period)),
      filters: query,
      generatedAt: new Date().toISOString(),
    }

    if (query.format === 'json') {
      return NextResponse.json(performanceData)
    }

    // Handle CSV export
    if (query.format === 'csv') {
      const csvHeaders = [
        'Student Name',
        'Course Name',
        'Teacher Name',
        'Enrollment Date',
        'Status',
        'Grade',
        'Completion Date'
      ]

      const csvRows = enrollments.map(enrollment => [
        enrollment.student.name,
        query.locale === 'ar' ? enrollment.course.nameAr : enrollment.course.name,
        enrollment.course.teacher ? 
          (query.locale === 'ar' ? enrollment.course.teacher.nameAr || enrollment.course.teacher.name : enrollment.course.teacher.name) : 
          'N/A',
        enrollment.enrollmentDate.toISOString().split('T')[0],
        enrollment.status,
        enrollment.grade || 'N/A',
        enrollment.completionDate ? enrollment.completionDate.toISOString().split('T')[0] : 'N/A'
      ])

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n')

      return new Response(csvContent, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="performance-report-${new Date().toISOString().split('T')[0]}.csv"`
        }
      })
    }

    // Handle PDF export (placeholder)
    if (query.format === 'pdf') {
      return NextResponse.json({ 
        message: 'PDF export functionality will be implemented with a PDF library',
        downloadUrl: '/api/reports/performance/pdf' 
      })
    }

    return NextResponse.json(performanceData)

  } catch (error) {
    console.error('Performance report error:', error)
    
    if (error instanceof z.ZodError) {
      console.error('Validation error:', error.issues)
      return NextResponse.json(
        { error: 'Invalid request parameters', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}