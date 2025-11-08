import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET individual invoice
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            email: true,
            phone: true,
            studentId: true,
            address: true,
            addressAr: true
          }
        },
        items: {
          include: {
            course: {
              select: {
                id: true,
                name: true,
                nameAr: true,
                fee: true,
                courseCode: true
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
            paymentMethod: true,
            receiptNumber: true
          }
        }
      }
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(invoice)
  } catch (error) {
    console.error('Invoice Fetch Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch invoice' },
      { status: 500 }
    )
  }
}

// PUT update invoice
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, notes, items, dueDate, taxRate, discountAmount } = body

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { items: true }
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    // Prepare update data
     
    const updateData: any = {}
    
    if (status) updateData.status = status
    if (notes !== undefined) updateData.notes = notes
    if (dueDate) updateData.dueDate = new Date(dueDate)
    if (taxRate !== undefined) updateData.taxRate = taxRate
    if (discountAmount !== undefined) updateData.discountAmount = discountAmount

    // If items are being updated, recalculate totals
    if (items) {
      const subtotal = items.reduce((sum: number, item: { quantity: number; unitPrice: number }) => 
        sum + (item.quantity * item.unitPrice), 0
      )
      const taxAmount = subtotal * ((taxRate || invoice.taxRate) / 100)
      const totalAmount = subtotal + taxAmount - (discountAmount || invoice.discountAmount)

      updateData.subtotal = subtotal
      updateData.taxAmount = taxAmount
      updateData.totalAmount = totalAmount
    }

    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: updateData,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            studentId: true
          }
        },
        items: {
          include: {
            course: true
          }
        },
        payments: true
      }
    })

    return NextResponse.json(updatedInvoice)
  } catch (error) {
    console.error('Invoice Update Error:', error)
    return NextResponse.json(
      { error: 'Failed to update invoice' },
      { status: 500 }
    )
  }
}

// DELETE invoice
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const invoice = await prisma.invoice.findUnique({
      where: { id }
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    // Check if invoice can be deleted (only draft invoices)
    if (invoice.status !== 'DRAFT') {
      return NextResponse.json(
        { error: 'Only draft invoices can be deleted' },
        { status: 400 }
      )
    }

    await prisma.invoice.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Invoice deleted successfully' })
  } catch (error) {
    console.error('Invoice Delete Error:', error)
    return NextResponse.json(
      { error: 'Failed to delete invoice' },
      { status: 500 }
    )
  }
}