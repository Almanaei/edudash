import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Filtering parameters
    const status = searchParams.get('status')
    const method = searchParams.get('method')
    const studentId = searchParams.get('studentId')
    const courseId = searchParams.get('courseId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const search = searchParams.get('search')

    // Sorting parameters
    const sortBy = searchParams.get('sortBy') || 'paymentDate'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Build where clause
     
    const where: any = {}

    if (status) {
      where.status = status
    }

    if (method) {
      where.paymentMethod = method
    }

    if (studentId) {
      where.studentId = studentId
    }

    if (startDate || endDate) {
      where.paymentDate = {}
      if (startDate) {
        where.paymentDate.gte = new Date(startDate)
      }
      if (endDate) {
        where.paymentDate.lte = new Date(endDate)
      }
    }

    // Search functionality
    if (search) {
      where.OR = [
        {
          student: {
            name: {
              contains: search
            }
          }
        },
        {
          student: {
            email: {
              contains: search
            }
          }
        },
        {
          receiptNumber: {
            contains: search
          }
        }
      ]
    }

    // Course-specific filtering
    if (courseId) {
      where.student = {
        enrollments: {
          some: {
            courseId: courseId
          }
        }
      }
    }

    // Get total count for pagination
    const totalCount = await prisma.payment.count({ where })

    // Fetch payments with relations
    const payments = await prisma.payment.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            enrollments: {
              include: {
                course: {
                  select: {
                    id: true,
                    name: true,
                    nameAr: true,
                    fee: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        [sortBy]: sortOrder as 'asc' | 'desc'
      },
      skip,
      take: limit
    })

    // Calculate summary statistics
    const totalAmount = await prisma.payment.aggregate({
      where,
      _sum: {
        amount: true
      }
    })

    const statusCounts = await prisma.payment.groupBy({
      by: ['status'],
      where,
      _count: {
        _all: true
      },
      _sum: {
        amount: true
      }
    })

    const methodCounts = await prisma.payment.groupBy({
      by: ['paymentMethod'],
      where,
      _count: {
        _all: true
      },
      _sum: {
        amount: true
      }
    })

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit)
    const hasNextPage = page < totalPages
    const hasPreviousPage = page > 1

    return NextResponse.json({
      payments,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage,
        hasPreviousPage
      },
      summary: {
        totalAmount: totalAmount._sum.amount || 0,
        statusBreakdown: statusCounts.map(item => ({
          status: item.status,
          count: item._count?._all || 0,
          amount: item._sum?.amount || 0
        })),
        methodBreakdown: methodCounts.map(item => ({
          method: item.paymentMethod,
          count: item._count?._all || 0,
          amount: item._sum?.amount || 0
        }))
      }
    })

  } catch (error) {
    console.error('Payments API Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payments' },
      { status: 500 }
    )
  }
}

// POST endpoint for creating new payments
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { studentId, amount, method, description } = body

    // Validate required fields
    if (!studentId || !amount || !method) {
      return NextResponse.json(
        { error: 'Missing required fields: studentId, amount, method' },
        { status: 400 }
      )
    }

    // Verify student exists
    const student = await prisma.student.findUnique({
      where: { id: studentId }
    })

    if (!student) {
      return NextResponse.json(
        { error: 'Student not found' },
        { status: 404 }
      )
    }

    // Create payment
    const payment = await prisma.payment.create({
      data: {
        studentId,
        amount: parseFloat(amount),
        paymentMethod: method,
        description: description || `Payment from ${student.name}`,
        status: 'PENDING',
        paymentDate: new Date(),
        receiptNumber: `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        }
      }
    })

    return NextResponse.json(payment, { status: 201 })

  } catch (error) {
    console.error('Payment Creation Error:', error)
    return NextResponse.json(
      { error: 'Failed to create payment' },
      { status: 500 }
    )
  }
}