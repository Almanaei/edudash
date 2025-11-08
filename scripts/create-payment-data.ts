import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createPaymentData() {
  console.log('🔄 Creating additional payment test data...')

  try {
    // Get existing students and courses
    const students = await prisma.student.findMany({
      include: {
        enrollments: {
          include: {
            course: true
          }
        }
      }
    })

    const courses = await prisma.course.findMany()

    console.log(`Found ${students.length} students and ${courses.length} courses`)

    // Create more students if needed
    if (students.length < 5) {
      const additionalStudents = await Promise.all([
        prisma.student.create({
          data: {
            studentId: 'S002',
            name: 'Ahmad Ali',
            nameAr: 'أحمد علي',
            email: 'ahmad.ali@student.edudash.com',
            phone: '+1234567894',
            dateOfBirth: new Date('2006-05-15'),
            enrollmentDate: new Date('2023-09-01'),
            address: '123 Main Street',
            guardianName: 'Mohamed Ali',
            guardianPhone: '+1234567895',
            guardianEmail: 'mohamed.ali@parent.edudash.com',
            feesStatus: 'PENDING',
            isActive: true,
          }
        }),
        prisma.student.create({
          data: {
            studentId: 'S003',
            name: 'Fatima Hassan',
            nameAr: 'فاطمة حسن',
            email: 'fatima.hassan@student.edudash.com',
            phone: '+1234567896',
            dateOfBirth: new Date('2007-08-22'),
            enrollmentDate: new Date('2023-09-01'),
            address: '456 Oak Avenue',
            guardianName: 'Hassan Ahmed',
            guardianPhone: '+1234567897',
            guardianEmail: 'hassan.ahmed@parent.edudash.com',
            feesStatus: 'PARTIAL',
            isActive: true,
          }
        }),
        prisma.student.create({
          data: {
            studentId: 'S004',
            name: 'Omar Khaled',
            nameAr: 'عمر خالد',
            email: 'omar.khaled@student.edudash.com',
            phone: '+1234567898',
            dateOfBirth: new Date('2006-12-10'),
            enrollmentDate: new Date('2023-09-01'),
            address: '789 Pine Road',
            guardianName: 'Khaled Omar',
            guardianPhone: '+1234567899',
            guardianEmail: 'khaled.omar@parent.edudash.com',
            feesStatus: 'OVERDUE',
            isActive: true,
          }
        }),
        prisma.student.create({
          data: {
            studentId: 'S005',
            name: 'Nora Ibrahim',
            nameAr: 'نورا إبراهيم',
            email: 'nora.ibrahim@student.edudash.com',
            phone: '+1234567800',
            dateOfBirth: new Date('2007-02-28'),
            enrollmentDate: new Date('2023-09-01'),
            address: '321 Elm Street',
            guardianName: 'Ibrahim Nora',
            guardianPhone: '+1234567801',
            guardianEmail: 'ibrahim.nora@parent.edudash.com',
            feesStatus: 'PAID',
            isActive: true,
          }
        })
      ])

      console.log(`✅ Created ${additionalStudents.length} additional students`)

      // Create enrollments for new students
      for (const student of additionalStudents) {
        const randomCourse = courses[Math.floor(Math.random() * courses.length)]
        await prisma.enrollment.create({
          data: {
            studentId: student.id,
            courseId: randomCourse.id,
            enrollmentDate: new Date('2024-09-01'),
            status: 'ACTIVE',
          }
        })
      }
    }

    // Get updated student list
    const allStudents = await prisma.student.findMany()

    // Create diverse payment records
    const paymentMethods = ['CASH', 'BANK_TRANSFER', 'CREDIT_CARD', 'CHEQUE', 'ONLINE']
    const paymentStatuses = ['COMPLETED', 'PENDING', 'FAILED', 'REFUNDED']
    
    const payments = []
    
    for (let i = 0; i < 20; i++) {
      const randomStudent = allStudents[Math.floor(Math.random() * allStudents.length)]
      const randomMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)]
      const randomStatus = paymentStatuses[Math.floor(Math.random() * paymentStatuses.length)]
      
      // Create payments with dates spread across the year
      const randomDate = new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1)
      
      const payment = await prisma.payment.create({
        data: {
          studentId: randomStudent.id,
          amount: Math.floor(Math.random() * 1000) + 200, // Random amount between 200-1200
          paymentMethod: randomMethod as any,
          status: randomStatus as any,
          paymentDate: randomDate,
          receiptNumber: `PAY-${Date.now()}-${i}`,
          description: `Payment ${i + 1} - ${randomMethod}`,
        }
      })
      
      payments.push(payment)
    }

    console.log(`✅ Created ${payments.length} test payments`)

    // Create some specific test cases
    const specificPayments = await Promise.all([
      // Recent completed payment
      prisma.payment.create({
        data: {
          studentId: allStudents[0].id,
          amount: 500,
          paymentMethod: 'CREDIT_CARD',
          status: 'COMPLETED',
          paymentDate: new Date(),
          receiptNumber: `PAY-RECENT-001`,
          description: 'Recent credit card payment',
        }
      }),
      // Pending payment with large amount
      prisma.payment.create({
        data: {
          studentId: allStudents[1].id,
          amount: 1500,
          paymentMethod: 'BANK_TRANSFER',
          status: 'PENDING',
          paymentDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
          receiptNumber: `PAY-PENDING-001`,
          description: 'Large pending bank transfer',
        }
      }),
      // Failed payment
      prisma.payment.create({
        data: {
          studentId: allStudents[2].id,
          amount: 300,
          paymentMethod: 'ONLINE',
          status: 'FAILED',
          paymentDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          receiptNumber: `PAY-FAILED-001`,
          description: 'Failed online payment - insufficient funds',
        }
      }),
      // Refunded payment
      prisma.payment.create({
        data: {
          studentId: allStudents[3].id,
          amount: 750,
          paymentMethod: 'CASH',
          status: 'REFUNDED',
          paymentDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Week ago
          receiptNumber: `PAY-REFUNDED-001`,
          description: 'Refunded cash payment - course cancelled',
        }
      })
    ])

    console.log(`✅ Created ${specificPayments.length} specific test payments`)

    console.log('🎉 Payment test data creation completed!')
    
    // Show summary
    const totalPayments = await prisma.payment.count()
    const totalStudents = await prisma.student.count()
    console.log(`📊 Database now contains:`)
    console.log(`   - ${totalStudents} students`)
    console.log(`   - ${totalPayments} payments`)

  } catch (error) {
    console.error('❌ Error creating payment data:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createPaymentData()