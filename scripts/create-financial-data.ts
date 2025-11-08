import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createFinancialTestData() {
  console.log('Creating additional financial test data...')

  // Get existing students
  const students = await prisma.student.findMany()
  const courses = await prisma.course.findMany()

  if (students.length === 0 || courses.length === 0) {
    console.log('No students or courses found. Please run the main seed first.')
    return
  }

  // Create additional payments for the last 12 months
  const payments = []
  const currentDate = new Date()

  for (let monthOffset = 0; monthOffset < 12; monthOffset++) {
    const paymentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - monthOffset, 15)
    
    // Create 3-8 payments per month
    const paymentsInMonth = 3 + Math.floor(Math.random() * 6)
    
    for (let i = 0; i < paymentsInMonth; i++) {
      const student = students[Math.floor(Math.random() * students.length)]
      const course = courses[Math.floor(Math.random() * courses.length)]
      
      // Vary payment date within the month
      const dayOffset = Math.floor(Math.random() * 28) + 1
      const specificPaymentDate = new Date(paymentDate.getFullYear(), paymentDate.getMonth(), dayOffset)
      
      // Random payment status (80% completed, 15% pending, 5% failed)
      const statuses = ['COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'PENDING', 'FAILED'] as const
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      
      // Random payment method
      const methods = ['CASH', 'BANK_TRANSFER', 'CREDIT_CARD', 'ONLINE'] as const
      const method = methods[Math.floor(Math.random() * methods.length)]
      
      // Amount based on course fee with some variation
      const baseAmount = course.fee
      const variation = (Math.random() - 0.5) * 0.1 // ±5% variation
      const amount = Math.round(baseAmount * (1 + variation))

      payments.push({
        id: `payment-${monthOffset}-${i}`,
        studentId: student.id,
        amount,
        status,
        paymentDate: specificPaymentDate,
        paymentMethod: method,
        description: `Payment for ${course.name}`,
      })
    }
  }

  // Create all payments
  for (const payment of payments) {
    try {
      await prisma.payment.upsert({
        where: { id: payment.id },
        update: {},
        create: payment,
      })
    } catch (error) {
      console.log(`Payment ${payment.id} already exists, skipping...`)
    }
  }

  console.log(`✅ Created ${payments.length} payments across 12 months`)

  // Update student fees status based on their payments
  for (const student of students) {
    const studentPayments = await prisma.payment.findMany({
      where: { studentId: student.id }
    })

    const totalPaid = studentPayments
      .filter(p => p.status === 'COMPLETED')
      .reduce((sum, p) => sum + p.amount, 0)

    const totalPending = studentPayments
      .filter(p => p.status === 'PENDING')
      .reduce((sum, p) => sum + p.amount, 0)

    // Determine fees status
    let feesStatus = 'PENDING'
    if (totalPaid > 0 && totalPending === 0) {
      feesStatus = 'PAID'
    } else if (totalPaid > 0 && totalPending > 0) {
      feesStatus = 'PARTIAL'
    } else if (totalPending > 0) {
      // Check if payments are overdue (more than 30 days)
      const oldestPending = studentPayments
        .filter(p => p.status === 'PENDING')
        .sort((a, b) => a.paymentDate.getTime() - b.paymentDate.getTime())[0]
      
      if (oldestPending) {
        const daysDiff = (new Date().getTime() - oldestPending.paymentDate.getTime()) / (1000 * 3600 * 24)
        if (daysDiff > 30) {
          feesStatus = 'OVERDUE'
        }
      }
    }

    await prisma.student.update({
      where: { id: student.id },
      data: { feesStatus: feesStatus as any }
    })
  }

  console.log('✅ Updated student fees status')

  // Create additional enrollments for financial tracking
  const additionalEnrollments = []
  for (let monthOffset = 0; monthOffset < 6; monthOffset++) {
    const enrollmentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - monthOffset, 10)
    
    // 1-3 enrollments per month
    const enrollmentsInMonth = 1 + Math.floor(Math.random() * 3)
    
    for (let i = 0; i < enrollmentsInMonth; i++) {
      const student = students[Math.floor(Math.random() * students.length)]
      const course = courses[Math.floor(Math.random() * courses.length)]
      
      // Check if enrollment already exists
      const existingEnrollment = await prisma.enrollment.findFirst({
        where: {
          studentId: student.id,
          courseId: course.id
        }
      })

      if (!existingEnrollment) {
        additionalEnrollments.push({
          studentId: student.id,
          courseId: course.id,
          enrollmentDate,
          status: 'ACTIVE' as const
        })
      }
    }
  }

  // Create additional enrollments
  for (const enrollment of additionalEnrollments) {
    try {
      await prisma.enrollment.create({
        data: enrollment
      })
    } catch (error) {
      // Enrollment might already exist, skip
    }
  }

  console.log(`✅ Created ${additionalEnrollments.length} additional enrollments`)
  console.log('🎉 Financial test data created successfully!')
}

createFinancialTestData()
  .catch((e) => {
    console.error('❌ Error creating financial test data:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })