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
    const studentId = searchParams.get('studentId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const search = searchParams.get('search')

    // Sorting parameters
    const sortBy = searchParams.get('sortBy') || 'issueDate'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Build where clause
     
    const where: any = {}

    if (status) {
      where.status = status
    }

    if (studentId) {
      where.studentId = studentId
    }

    if (startDate || endDate) {
      where.issueDate = {}
      if (startDate) {
        where.issueDate.gte = new Date(startDate)
      }
      if (endDate) {
        where.issueDate.lte = new Date(endDate)
      }
    }

    // Search functionality
    if (search) {
      where.OR = [
        {
          invoiceNumber: {
            contains: search
          }
        },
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
        }
      ]
    }

    // Get total count for pagination
    const totalCount = await prisma.invoice.count({ where })

    // Fetch invoices with relations
    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            email: true,
            phone: true,
            studentId: true
          }
        },
        items: {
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
        },
        payments: {
          select: {
            id: true,
            amount: true,
            paymentDate: true,
            status: true,
            paymentMethod: true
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
    const totalAmount = await prisma.invoice.aggregate({
      where,
      _sum: {
        totalAmount: true
      }
    })

    const statusCounts = await prisma.invoice.groupBy({
      by: ['status'],
      where,
      _count: {
        _all: true
      },
      _sum: {
        totalAmount: true
      }
    })

    // Calculate paid and pending amounts
    const paidAmount = await prisma.invoice.aggregate({
      where: {
        ...where,
        status: 'PAID'
      },
      _sum: {
        totalAmount: true
      }
    })

    const pendingAmount = await prisma.invoice.aggregate({
      where: {
        ...where,
        status: { in: ['SENT', 'VIEWED', 'OVERDUE'] }
      },
      _sum: {
        totalAmount: true
      }
    })

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit)
    const hasNextPage = page < totalPages
    const hasPreviousPage = page > 1

    return NextResponse.json({
      invoices,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage,
        hasPreviousPage
      },
      summary: {
        totalAmount: totalAmount._sum.totalAmount || 0,
        paidAmount: paidAmount._sum.totalAmount || 0,
        pendingAmount: pendingAmount._sum.totalAmount || 0,
        statusBreakdown: statusCounts.map(item => ({
          status: item.status,
          count: item._count._all,
          amount: item._sum.totalAmount || 0
        }))
      }
    })

  } catch (error) {
    console.error('Invoices API Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch invoices' },
      { status: 500 }
    )
  }
}

// POST endpoint for creating new invoices
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { studentId, items, notes, dueDate, taxRate = 0, discountAmount = 0 } = body

    // Validate required fields
    if (!studentId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields: studentId, items' },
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

    // Calculate totals
    const subtotal = items.reduce((sum: number, item: { quantity: number; unitPrice: number }) => 
      sum + (item.quantity * item.unitPrice), 0
    )
    const taxAmount = subtotal * (taxRate / 100)
    const totalAmount = subtotal + taxAmount - discountAmount

    // Generate invoice number
    const invoiceCount = await prisma.invoice.count()
    const invoiceNumber = `INV-${new Date().getFullYear()}-${(invoiceCount + 1).toString().padStart(4, '0')}`

    // Create invoice with items
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        studentId,
        dueDate: new Date(dueDate || Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        subtotal,
        taxRate,
        taxAmount,
        discountAmount,
        totalAmount,
        notes,
        status: 'DRAFT',
        items: {
          create: items.map((item: { 
            description: string; 
            descriptionAr?: string; 
            quantity?: number; 
            unitPrice: number; 
            courseId?: string 
          }) => ({
            description: item.description,
            descriptionAr: item.descriptionAr,
            quantity: item.quantity || 1,
            unitPrice: item.unitPrice,
            totalPrice: (item.quantity || 1) * item.unitPrice,
            courseId: item.courseId
          }))
        }
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            studentId: true
          }
        },
        items: {
          include: {
            course: true
          }
        }
      }
    })

    return NextResponse.json(invoice, { status: 201 })

  } catch (error) {
    console.error('Invoice Creation Error:', error)
    return NextResponse.json(
      { error: 'Failed to create invoice' },
      { status: 500 }
    )
  }
}