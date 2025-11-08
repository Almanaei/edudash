import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month' // month, quarter, year
    const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString())

    // Calculate date ranges
    const startDate = new Date(year, 0, 1)
    const endDate = new Date(year + 1, 0, 1)

    // Get revenue data from payments
    const revenueData = await prisma.payment.groupBy({
      by: ['paymentDate'],
      where: {
        paymentDate: {
          gte: startDate,
          lt: endDate,
        },
        status: 'COMPLETED',
      },
      _sum: {
        amount: true,
      },
      orderBy: {
        paymentDate: 'asc',
      },
    })

    // Get enrollment data
    const enrollmentData = await prisma.enrollment.groupBy({
      by: ['enrollmentDate'],
      where: {
        enrollmentDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      _count: {
        id: true,
      },
      orderBy: {
        enrollmentDate: 'asc',
      },
    })

    // Get payment status distribution
    const paymentStatusData = await prisma.payment.groupBy({
      by: ['status'],
      where: {
        paymentDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      _sum: {
        amount: true,
      },
      _count: {
        id: true,
      },
    })

    // Get fee status by student
    const feeStatusData = await prisma.student.findMany({
      select: {
        id: true,
        name: true,
        nameAr: true,
        feesStatus: true,
        payments: {
          where: {
            paymentDate: {
              gte: startDate,
              lt: endDate,
            },
          },
          select: {
            amount: true,
            status: true,
          },
        },
      },
    })

    // Get course revenue
    const courseRevenueData = await prisma.course.findMany({
      select: {
        id: true,
        name: true,
        nameAr: true,
        fee: true,
        enrollments: {
          where: {
            enrollmentDate: {
              gte: startDate,
              lt: endDate,
            },
          },
          include: {
            student: {
              select: {
                payments: {
                  where: {
                    paymentDate: {
                      gte: startDate,
                      lt: endDate,
                    },
                    status: 'COMPLETED',
                  },
                  select: {
                    amount: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            enrollments: true,
          },
        },
      },
    })

    // Calculate monthly revenue aggregation
    const monthlyRevenue = Array.from({ length: 12 }, (_, index) => {
      const month = index + 1
      const monthStart = new Date(year, index, 1)
      const monthEnd = new Date(year, index + 1, 1)
      
      const monthRevenue = revenueData
        .filter(item => {
          const date = new Date(item.paymentDate)
          return date >= monthStart && date < monthEnd
        })
        .reduce((sum, item) => sum + (item._sum.amount || 0), 0)

      const monthEnrollments = enrollmentData
        .filter(item => {
          const date = new Date(item.enrollmentDate)
          return date >= monthStart && date < monthEnd
        })
        .reduce((sum, item) => sum + item._count.id, 0)

      return {
        month: month,
        revenue: monthRevenue,
        enrollments: monthEnrollments,
        monthName: new Date(year, index).toLocaleString('default', { month: 'long' }),
        monthNameAr: new Date(year, index).toLocaleString('ar', { month: 'long' }),
      }
    })

    // Calculate totals
    const totalRevenue = revenueData.reduce((sum, item) => sum + (item._sum.amount || 0), 0)
    const totalEnrollments = enrollmentData.reduce((sum, item) => sum + item._count.id, 0)
    
    // Calculate pending and failed amounts
    const pendingPayments = await prisma.payment.aggregate({
      where: {
        status: 'PENDING',
        paymentDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    })

    const failedPayments = await prisma.payment.aggregate({
      where: {
        status: 'FAILED',
        paymentDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    })

    // Fee status summary
    const feeStatusSummary = feeStatusData.reduce((acc, student) => {
      const status = student.feesStatus
      if (!acc[status]) {
        acc[status] = { count: 0, totalAmount: 0 }
      }
      acc[status].count++
      acc[status].totalAmount += student.payments.reduce((sum, payment) => 
        payment.status === 'COMPLETED' ? sum + payment.amount : sum, 0
      )
      return acc
    }, {} as Record<string, { count: number; totalAmount: number }>)

    return NextResponse.json({
      overview: {
        totalRevenue,
        totalEnrollments,
        pendingAmount: pendingPayments._sum?.amount || 0,
        failedAmount: failedPayments._sum?.amount || 0,
        averageRevenuePerStudent: totalEnrollments > 0 ? totalRevenue / totalEnrollments : 0,
      },
      monthlyRevenue,
      paymentStatusData: paymentStatusData.map(item => ({
        status: item.status,
        amount: item._sum.amount || 0,
        count: item._count.id,
      })),
      feeStatusSummary,
      courseRevenue: courseRevenueData.map(course => ({
        id: course.id,
        name: course.name,
        nameAr: course.nameAr,
        fee: course.fee,
        enrollments: course._count.enrollments,
        totalRevenue: course.enrollments.reduce((sum, enrollment) => 
          sum + enrollment.student.payments.reduce((paySum, payment) => 
            paySum + payment.amount, 0
          ), 0
        ),
      })),
      period,
      year,
    })
  } catch (error) {
    console.error('Error fetching financial analytics:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}