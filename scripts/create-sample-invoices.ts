import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createSampleInvoices() {
  try {
    console.log('Creating sample invoices...')

    // Get some students and courses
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
      console.log('No students found. Please run the student seed script first.')
      return
    }

    const courses = await prisma.course.findMany()

    if (courses.length === 0) {
      console.log('No courses found. Please run the course seed script first.')
      return
    }

    // Create sample invoices
    const invoices = []

    // Invoice 1: Course enrollment invoice
    if (students[0]) {
      const invoice1 = await prisma.invoice.create({
        data: {
          invoiceNumber: `INV-${Date.now()}-001`,
          studentId: students[0].id,
          issueDate: new Date(),
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          status: 'SENT',
          taxRate: 5.0,
          subtotal: courses[0]?.fee || 500,
          taxAmount: ((courses[0]?.fee || 500) * 0.05),
          totalAmount: ((courses[0]?.fee || 500) * 1.05),
          discountAmount: 0,
          notes: 'Course enrollment fee for Mathematics 101',
          items: {
            create: [
              {
                description: courses[0]?.name || 'Mathematics 101',
                descriptionAr: courses[0]?.nameAr || 'الرياضيات 101',
                quantity: 1,
                unitPrice: courses[0]?.fee || 500,
                totalPrice: courses[0]?.fee || 500,
                courseId: courses[0]?.id
              }
            ]
          }
        },
        include: {
          items: true,
          student: true
        }
      })
      invoices.push(invoice1)
      console.log(`Created invoice: ${invoice1.invoiceNumber}`)
    }

    // Invoice 2: Multiple courses invoice
    if (students[1] && courses.length >= 2) {
      const invoice2 = await prisma.invoice.create({
        data: {
          invoiceNumber: `INV-${Date.now()}-002`,
          studentId: students[1].id,
          issueDate: new Date(),
          dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
          status: 'SENT',
          taxRate: 5.0,
          subtotal: ((courses[0]?.fee || 500) + (courses[1]?.fee || 600)),
          taxAmount: (((courses[0]?.fee || 500) + (courses[1]?.fee || 600)) * 0.05),
          totalAmount: (((courses[0]?.fee || 500) + (courses[1]?.fee || 600)) * 1.05 - 50),
          discountAmount: 50,
          notes: 'Multiple course enrollment with early bird discount',
          items: {
            create: [
              {
                description: courses[0]?.name || 'Mathematics 101',
                descriptionAr: courses[0]?.nameAr || 'الرياضيات 101',
                quantity: 1,
                unitPrice: courses[0]?.fee || 500,
                totalPrice: courses[0]?.fee || 500,
                courseId: courses[0]?.id
              },
              {
                description: courses[1]?.name || 'Physics 101',
                descriptionAr: courses[1]?.nameAr || 'الفيزياء 101',
                quantity: 1,
                unitPrice: courses[1]?.fee || 600,
                totalPrice: courses[1]?.fee || 600,
                courseId: courses[1]?.id
              }
            ]
          }
        },
        include: {
          items: true,
          student: true
        }
      })
      invoices.push(invoice2)
      console.log(`Created invoice: ${invoice2.invoiceNumber}`)
    }

    // Invoice 3: Custom services invoice
    if (students[2]) {
      const invoice3 = await prisma.invoice.create({
        data: {
          invoiceNumber: `INV-${Date.now()}-003`,
          studentId: students[2].id,
          issueDate: new Date(),
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
          status: 'DRAFT',
          taxRate: 0,
          subtotal: 325, // (4 * 75) + (1 * 25)
          taxAmount: 0,
          totalAmount: 325,
          discountAmount: 0,
          notes: 'Private tutoring sessions and study materials',
          items: {
            create: [
              {
                description: 'Private Tutoring Session (2 hours)',
                descriptionAr: 'جلسة تدريس خاصة (ساعتان)',
                quantity: 4,
                unitPrice: 75,
                totalPrice: 300
              },
              {
                description: 'Study Materials Package',
                descriptionAr: 'حزمة المواد الدراسية',
                quantity: 1,
                unitPrice: 25,
                totalPrice: 25
              }
            ]
          }
        },
        include: {
          items: true,
          student: true
        }
      })
      invoices.push(invoice3)
      console.log(`Created invoice: ${invoice3.invoiceNumber}`)
    }

    // Invoice 4: Overdue invoice
    if (students[3]) {
      const invoice4 = await prisma.invoice.create({
        data: {
          invoiceNumber: `INV-${Date.now()}-004`,
          studentId: students[3].id,
          issueDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000), // 45 days ago
          dueDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago (overdue)
          status: 'OVERDUE',
          taxRate: 5.0,
          subtotal: courses[2]?.fee || 550,
          taxAmount: ((courses[2]?.fee || 550) * 0.05),
          totalAmount: ((courses[2]?.fee || 550) * 1.05),
          discountAmount: 0,
          notes: 'Overdue course enrollment fee',
          items: {
            create: [
              {
                description: courses[2]?.name || 'Chemistry 101',
                descriptionAr: courses[2]?.nameAr || 'الكيمياء 101',
                quantity: 1,
                unitPrice: courses[2]?.fee || 550,
                totalPrice: courses[2]?.fee || 550,
                courseId: courses[2]?.id
              }
            ]
          }
        },
        include: {
          items: true,
          student: true
        }
      })
      invoices.push(invoice4)
      console.log(`Created invoice: ${invoice4.invoiceNumber}`)
    }

    // Invoice 5: Paid invoice
    if (students[4]) {
      const invoice5 = await prisma.invoice.create({
        data: {
          invoiceNumber: `INV-${Date.now()}-005`,
          studentId: students[4].id,
          issueDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
          dueDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
          status: 'PAID',
          taxRate: 5.0,
          subtotal: courses[1]?.fee || 600,
          taxAmount: ((courses[1]?.fee || 600) * 0.05),
          totalAmount: ((courses[1]?.fee || 600) * 1.05 - 25),
          discountAmount: 25,

          notes: 'Course enrollment - paid in full',
          items: {
            create: [
              {
                description: courses[1]?.name || 'Physics 101',
                descriptionAr: courses[1]?.nameAr || 'الفيزياء 101',
                quantity: 1,
                unitPrice: courses[1]?.fee || 600,
                totalPrice: courses[1]?.fee || 600,
                courseId: courses[1]?.id
              }
            ]
          }
        },
        include: {
          items: true,
          student: true
        }
      })
      invoices.push(invoice5)
      console.log(`Created invoice: ${invoice5.invoiceNumber}`)
    }

    console.log(`\n✅ Successfully created ${invoices.length} sample invoices!`)
    
    // Calculate and display totals for each invoice
    for (const invoice of invoices) {
      console.log(`\nInvoice ${invoice.invoiceNumber}:`)
      console.log(`  Student: ${invoice.student.name}`)
      console.log(`  Status: ${invoice.status}`)
      console.log(`  Items: ${invoice.items.length}`)
      console.log(`  Subtotal: $${invoice.subtotal.toFixed(2)}`)
      console.log(`  Tax (${invoice.taxRate}%): $${invoice.taxAmount.toFixed(2)}`)
      console.log(`  Discount: $${invoice.discountAmount.toFixed(2)}`)
      console.log(`  Total: $${invoice.totalAmount.toFixed(2)}`)
      
      // Check if there are any payments for this invoice
      const payments = await prisma.payment.findMany({
        where: { invoiceId: invoice.id }
      })
      if (payments.length > 0) {
        const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0)
        console.log(`  Paid: $${totalPaid.toFixed(2)}`)
      }
    }

  } catch (error) {
    console.error('Error creating sample invoices:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createSampleInvoices()