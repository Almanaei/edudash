import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET individual payment
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            feesStatus: true,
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
      }
    })

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(payment)
  } catch (error) {
    console.error('Payment Fetch Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payment' },
      { status: 500 }
    )
  }
}

// PUT update payment
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, amount, method, description } = body

    const payment = await prisma.payment.findUnique({
      where: { id }
    })

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      )
    }

    const updatedPayment = await prisma.payment.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(amount && { amount: parseFloat(amount) }),
        ...(method && { paymentMethod: method }),
        ...(description && { description }),
        updatedAt: new Date()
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

    // If payment status changed to COMPLETED, update student fee status
    if (status === 'COMPLETED' && payment.status !== 'COMPLETED') {
      const student = await prisma.student.findUnique({
        where: { id: payment.studentId },
        include: {
          payments: {
            where: { status: 'COMPLETED' }
          },
          enrollments: {
            include: {
              course: true
            }
          }
        }
      })

      if (student) {
        const totalPaid = student.payments.reduce((sum, p) => sum + p.amount, 0)
        const totalFees = student.enrollments.reduce((sum, e) => sum + e.course.fee, 0)
        
        let newFeeStatus = 'PAID'
        if (totalPaid < totalFees) {
          newFeeStatus = totalPaid > 0 ? 'PARTIAL' : 'PENDING'
        }

        await prisma.student.update({
          where: { id: student.id },
           
          data: { feesStatus: newFeeStatus as any }
        })
      }
    }

    return NextResponse.json(updatedPayment)
  } catch (error) {
    console.error('Payment Update Error:', error)
    return NextResponse.json(
      { error: 'Failed to update payment' },
      { status: 500 }
    )
  }
}

// DELETE payment
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payment = await prisma.payment.findUnique({
      where: { id }
    })

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      )
    }

    await prisma.payment.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Payment deleted successfully' })
  } catch (error) {
    console.error('Payment Delete Error:', error)
    return NextResponse.json(
      { error: 'Failed to delete payment' },
      { status: 500 }
    )
  }
}