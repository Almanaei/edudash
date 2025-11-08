import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createSampleInvoices() {
  try {
    console.log('🌱 Starting sample invoice creation...')

    // Get students
    const students = await prisma.student.findMany({
      include: {
        enrollments: {
          include: {
            course: true
          }
        }
      }
    })

    if (students.length === 0) {
      console.log('❌ No students found. Please run the seed script first: npm run db:seed')
      return
    }

    console.log(`✅ Found ${students.length} students`)

    // Create sample invoices
    const invoicesData = [
      {
        studentId: students[0].id,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        taxRate: 5.0,
        discountAmount: 0,
        notes: 'Mathematics course enrollment fee',
        status: 'SENT',
        items: [
          {
            description: 'Mathematics Course Fee',
            descriptionAr: 'رسوم دورة الرياضيات',
            quantity: 1,
            unitPrice: 500,
            totalPrice: 500,
            courseId: students[0].enrollments[0]?.course?.id
          },
          {
            description: 'Study Materials',
            descriptionAr: 'المواد الدراسية',
            quantity: 1,
            unitPrice: 50,
            totalPrice: 50
          }
        ]
      },
      {
        studentId: students[0].id,
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
        taxRate: 5.0,
        discountAmount: 25,
        notes: 'Literature course with early bird discount',
        status: 'SENT',
        items: [
          {
            description: 'Literature Course Fee',
            descriptionAr: 'رسوم دورة الأدب',
            quantity: 1,
            unitPrice: 450,
            totalPrice: 450
          }
        ]
      },
      {
        studentId: students[0].id,
        dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago (overdue)
        taxRate: 0,
        discountAmount: 0,
        notes: 'Private tutoring sessions - OVERDUE',
        status: 'OVERDUE',
        items: [
          {
            description: 'Private Tutoring Session (2 hours)',
            descriptionAr: 'جلسة تدريس خاصة (ساعتان)',
            quantity: 3,
            unitPrice: 75,
            totalPrice: 225
          }
        ]
      }
    ]

    const createdInvoices = []

    for (let i = 0; i < invoicesData.length; i++) {
      const invoiceData = invoicesData[i]
      
      // Calculate totals
      const subtotal = invoiceData.items.reduce((sum, item) => sum + item.totalPrice, 0)
      const taxAmount = subtotal * (invoiceData.taxRate / 100)
      const totalAmount = subtotal + taxAmount - invoiceData.discountAmount

      // Generate invoice number
      const invoiceCount = await prisma.invoice.count()
      const invoiceNumber = `INV-${new Date().getFullYear()}-${(invoiceCount + i + 1).toString().padStart(4, '0')}`

      const invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          studentId: invoiceData.studentId,
          dueDate: invoiceData.dueDate,
          subtotal,
          taxRate: invoiceData.taxRate,
          taxAmount,
          discountAmount: invoiceData.discountAmount,
          totalAmount,
          notes: invoiceData.notes,
          status: invoiceData.status as any,
          items: {
            create: invoiceData.items.map(item => ({
              description: item.description,
              descriptionAr: item.descriptionAr,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
              courseId: item.courseId
            }))
          }
        },
        include: {
          student: true,
          items: true
        }
      })

      createdInvoices.push(invoice)
      console.log(`✅ Created invoice: ${invoice.invoiceNumber} for ${invoice.student.name} - Total: $${invoice.totalAmount}`)
    }

    console.log(`\n🎉 Successfully created ${createdInvoices.length} sample invoices!`)

    // Display summary
    console.log('\n📊 Summary:')
    for (const invoice of createdInvoices) {
      console.log(`  • ${invoice.invoiceNumber}: $${invoice.totalAmount} (${invoice.status})`)
    }

    // Create some sample payments for one invoice to show paid status
    if (createdInvoices.length > 0) {
      const paidInvoice = createdInvoices[0]
      
      await prisma.payment.create({
        data: {
          amount: paidInvoice.totalAmount,
          paymentDate: new Date(),
          paymentMethod: 'BANK_TRANSFER',
          status: 'COMPLETED',
          description: `Payment for invoice ${paidInvoice.invoiceNumber}`,
          studentId: paidInvoice.studentId,
          invoiceId: paidInvoice.id,
          receiptNumber: `RCP-${Date.now()}`
        }
      })

      // Update invoice status to PAID
      await prisma.invoice.update({
        where: { id: paidInvoice.id },
        data: { status: 'PAID' }
      })

      console.log(`💰 Created payment for ${paidInvoice.invoiceNumber} and marked as PAID`)
    }

  } catch (error) {
    console.error('❌ Error creating sample invoices:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createSampleInvoices()