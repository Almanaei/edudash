import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(_request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Calculate date ranges
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth()
    
    const startOfCurrentMonth = new Date(currentYear, currentMonth, 1)
    const startOfPreviousMonth = new Date(currentYear, currentMonth - 1, 1)

    // Get total counts
    const [
      totalStudents,
      totalCourses,
      totalTeachers,
      activeEnrollments,
    ] = await Promise.all([
      prisma.student.count({ where: { isActive: true } }),
      prisma.course.count({ where: { isActive: true } }),
      prisma.teacher.count({ where: { isActive: true } }),
      prisma.enrollment.count({
        where: {
          course: { isActive: true }
        }
      }),
    ])

    // Get current month revenue
    const currentMonthRevenue = await prisma.payment.aggregate({
      where: {
        status: 'COMPLETED',
        paymentDate: {
          gte: startOfCurrentMonth,
        },
      },
      _sum: {
        amount: true,
      },
    })

    // Get previous month revenue for comparison
    const previousMonthRevenue = await prisma.payment.aggregate({
      where: {
        status: 'COMPLETED',
        paymentDate: {
          gte: startOfPreviousMonth,
          lt: startOfCurrentMonth,
        },
      },
      _sum: {
        amount: true,
      },
    })

    // Get current month enrollments
    const currentMonthEnrollments = await prisma.enrollment.count({
      where: {
        enrollmentDate: {
          gte: startOfCurrentMonth,
        },
      },
    })

    // Get previous month enrollments for comparison
    const previousMonthEnrollments = await prisma.enrollment.count({
      where: {
        enrollmentDate: {
          gte: startOfPreviousMonth,
          lt: startOfCurrentMonth,
        },
      },
    })

    // Get recent activities (last 10 activities)
    const recentActivities = await prisma.$queryRaw`
      SELECT 
        'student' as type,
        s.id,
        s.name,
        s.nameAr,
        s.createdAt,
        'created' as action
      FROM students s
      WHERE s.createdAt >= datetime('now', '-30 days')
      
      UNION ALL
      
      SELECT 
        'course' as type,
        c.id,
        c.name,
        c.nameAr,
        c.createdAt,
        'created' as action
      FROM courses c
      WHERE c.createdAt >= datetime('now', '-30 days')
      
      UNION ALL
      
      SELECT 
        'enrollment' as type,
        e.id,
        s.name,
        s.nameAr,
        e.enrollmentDate as createdAt,
        'enrolled' as action
      FROM enrollments e
      JOIN students s ON e.studentId = s.id
      WHERE e.enrollmentDate >= datetime('now', '-30 days')
      
      ORDER BY createdAt DESC
      LIMIT 10
    ` as Array<{
      type: string
      id: string
      name: string
      nameAr: string
      createdAt: Date
      action: string
    }>

    // Get enrollment trends for the last 6 months
    const enrollmentTrends = await prisma.$queryRaw`
      SELECT 
        strftime('%Y-%m', enrollmentDate) as month,
        COUNT(*) as count
      FROM enrollments
      WHERE enrollmentDate >= datetime('now', '-6 months')
      GROUP BY strftime('%Y-%m', enrollmentDate)
      ORDER BY month ASC
    ` as Array<{
      month: string
      count: number
    }>

    // Get revenue trends for the last 6 months
    const revenueTrends = await prisma.$queryRaw`
      SELECT 
        strftime('%Y-%m', paymentDate) as month,
        SUM(amount) as revenue
      FROM payments
      WHERE paymentDate >= datetime('now', '-6 months')
        AND status = 'COMPLETED'
      GROUP BY strftime('%Y-%m', paymentDate)
      ORDER BY month ASC
    ` as Array<{
      month: string
      revenue: number
    }>

    // Get pending payments count
    const pendingPayments = await prisma.payment.count({
      where: {
        status: 'PENDING',
      },
    })

    // Get upcoming courses (starting within next 30 days)
    const upcomingCourses = await prisma.course.findMany({
      where: {
        startDate: {
          gte: now,
          lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        },
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        nameAr: true,
        startDate: true,
        endDate: true,
        _count: {
          select: {
            enrollments: true,
          },
        },
      },
      orderBy: {
        startDate: 'asc',
      },
      take: 5,
    })

    // Get top performing courses by enrollment
    const topCourses = await prisma.course.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        nameAr: true,
        fee: true,
        _count: {
          select: {
            enrollments: true,
          },
        },
      },
      orderBy: {
        enrollments: {
          _count: 'desc',
        },
      },
      take: 5,
    })

    // Calculate growth percentages
    const revenueGrowth = previousMonthRevenue._sum.amount 
      ? ((currentMonthRevenue._sum.amount || 0) - (previousMonthRevenue._sum.amount || 0)) / (previousMonthRevenue._sum.amount || 1) * 100
      : 100

    const enrollmentGrowth = previousMonthEnrollments 
      ? ((currentMonthEnrollments - previousMonthEnrollments) / previousMonthEnrollments) * 100
      : 100

    return NextResponse.json({
      overview: {
        totalStudents,
        totalCourses,
        totalTeachers,
        activeEnrollments,
        currentMonthRevenue: currentMonthRevenue._sum.amount || 0,
        previousMonthRevenue: previousMonthRevenue._sum.amount || 0,
        currentMonthEnrollments,
        previousMonthEnrollments,
        revenueGrowth,
        enrollmentGrowth,
        pendingPayments,
      },
      recentActivities,
      enrollmentTrends: enrollmentTrends.map(item => {
        const date = new Date(item.month + '-01'); // Convert YYYY-MM to date
        return {
          month: item.month, // Keep YYYY-MM format
          monthName: date.toLocaleString('default', { month: 'long', year: 'numeric' }),
          monthNameAr: date.toLocaleString('ar', { month: 'long', year: 'numeric' }),
          count: item.count,
        };
      }),
      revenueTrends: revenueTrends.map(item => {
        const date = new Date(item.month + '-01'); // Convert YYYY-MM to date
        return {
          month: item.month, // Keep YYYY-MM format
          monthName: date.toLocaleString('default', { month: 'long', year: 'numeric' }),
          monthNameAr: date.toLocaleString('ar', { month: 'long', year: 'numeric' }),
          revenue: item.revenue,
        };
      }),
      upcomingCourses,
      topCourses,
    })
  } catch (error) {
    console.error('Error fetching dashboard overview:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}