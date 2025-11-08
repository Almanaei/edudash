import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Create permissions first
  const permissions = await Promise.all([
    // User Management Permissions
    prisma.permission.upsert({
      where: { name: 'users.create' },
      update: {},
      create: {
        name: 'users.create',
        description: 'Create new users',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'users.read' },
      update: {},
      create: {
        name: 'users.read',
        description: 'View user information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'users.update' },
      update: {},
      create: {
        name: 'users.update',
        description: 'Update user information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'users.delete' },
      update: {},
      create: {
        name: 'users.delete',
        description: 'Delete users',
      }
    }),
    
    // Teacher Management Permissions
    prisma.permission.upsert({
      where: { name: 'teachers.create' },
      update: {},
      create: {
        name: 'teachers.create',
        description: 'Create new teachers',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'teachers.read' },
      update: {},
      create: {
        name: 'teachers.read',
        description: 'View teacher information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'teachers.update' },
      update: {},
      create: {
        name: 'teachers.update',
        description: 'Update teacher information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'teachers.delete' },
      update: {},
      create: {
        name: 'teachers.delete',
        description: 'Delete teachers',
      }
    }),

    // Student Management Permissions
    prisma.permission.upsert({
      where: { name: 'students.create' },
      update: {},
      create: {
        name: 'students.create',
        description: 'Create new students',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'students.read' },
      update: {},
      create: {
        name: 'students.read',
        description: 'View student information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'students.update' },
      update: {},
      create: {
        name: 'students.update',
        description: 'Update student information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'students.delete' },
      update: {},
      create: {
        name: 'students.delete',
        description: 'Delete students',
      }
    }),

    // Course Management Permissions
    prisma.permission.upsert({
      where: { name: 'courses.create' },
      update: {},
      create: {
        name: 'courses.create',
        description: 'Create new courses',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'courses.read' },
      update: {},
      create: {
        name: 'courses.read',
        description: 'View course information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'courses.update' },
      update: {},
      create: {
        name: 'courses.update',
        description: 'Update course information',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'courses.delete' },
      update: {},
      create: {
        name: 'courses.delete',
        description: 'Delete courses',
      }
    }),

    // Reports Permissions
    prisma.permission.upsert({
      where: { name: 'reports.read' },
      update: {},
      create: {
        name: 'reports.read',
        description: 'View reports',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'reports.create' },
      update: {},
      create: {
        name: 'reports.create',
        description: 'Create reports',
      }
    }),

    // Analytics Permissions
    prisma.permission.upsert({
      where: { name: 'analytics.read' },
      update: {},
      create: {
        name: 'analytics.read',
        description: 'View analytics data',
      }
    }),

    // Financial Permissions
    prisma.permission.upsert({
      where: { name: 'financial.read' },
      update: {},
      create: {
        name: 'financial.read',
        description: 'View financial data',
      }
    }),

    // Settings Permissions
    prisma.permission.upsert({
      where: { name: 'settings.read' },
      update: {},
      create: {
        name: 'settings.read',
        description: 'View system settings',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'settings.update' },
      update: {},
      create: {
        name: 'settings.update',
        description: 'Update system settings',
      }
    }),

    // Legacy permissions for backward compatibility
    prisma.permission.upsert({
      where: { name: 'ADMIN_ALL' },
      update: {},
      create: {
        name: 'ADMIN_ALL',
        description: 'Full administrative access to all resources',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'TEACHER_ACCESS' },
      update: {},
      create: {
        name: 'TEACHER_ACCESS',
        description: 'Teacher access to courses and students',
      }
    }),
    prisma.permission.upsert({
      where: { name: 'STUDENT_ACCESS' },
      update: {},
      create: {
        name: 'STUDENT_ACCESS',
        description: 'Student access to own data',
      }
    }),
  ])

  console.log('✅ Created permissions:', permissions.map(p => p.name))

  // Create admin user
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@edudash.com' },
    update: {},
    create: {
      email: 'admin@edudash.com',
      name: 'Admin User',
      role: 'SUPER_ADMIN',
      languagePreference: 'en',
      permissions: {
        connect: [
          { name: 'users.create' },
          { name: 'users.read' },
          { name: 'users.update' },
          { name: 'users.delete' },
          { name: 'teachers.create' },
          { name: 'teachers.read' },
          { name: 'teachers.update' },
          { name: 'teachers.delete' },
          { name: 'students.create' },
          { name: 'students.read' },
          { name: 'students.update' },
          { name: 'students.delete' },
          { name: 'courses.create' },
          { name: 'courses.read' },
          { name: 'courses.update' },
          { name: 'courses.delete' },
          { name: 'reports.read' },
          { name: 'reports.create' },
          { name: 'analytics.read' },
          { name: 'financial.read' },
          { name: 'settings.read' },
          { name: 'settings.update' },
          { name: 'ADMIN_ALL' },
        ]
      }
    },
    include: {
      permissions: true
    }
  })

  console.log('✅ Created admin user:', adminUser.email)

  // Create sample courses
  const courses = await Promise.all([
    prisma.course.upsert({
      where: { courseCode: 'MATH10' },
      update: {},
      create: {
        courseCode: 'MATH10',
        name: 'Mathematics Grade 10',
        nameAr: 'الرياضيات الصف العاشر',
        description: 'Advanced Mathematics for Grade 10 students',
        duration: 180,
        fee: 500,
        maxStudents: 30,
        level: 'INTERMEDIATE',
        isActive: true,
      }
    }),
    prisma.course.upsert({
      where: { courseCode: 'ENG11' },
      update: {},
      create: {
        courseCode: 'ENG11',
        name: 'English Literature Grade 11',
        nameAr: 'الأدب الإنجليزي الصف الحادي عشر',
        description: 'English Literature and Creative Writing',
        duration: 180,
        fee: 450,
        maxStudents: 25,
        level: 'ADVANCED',
        isActive: true,
      }
    }),
  ])

  console.log('✅ Created courses:', courses.map(c => c.name))

  // Create sample teacher
  const teacher = await prisma.teacher.upsert({
    where: { employeeId: 'T001' },
    update: {},
    create: {
      employeeId: 'T001',
      name: 'John Smith',
      nameAr: 'جون سميث',
      email: 'john.smith@edudash.com',
      phone: '+1234567891',
      address: '456 Teacher Lane',
      specialization: 'Mathematics',
      specializationAr: 'الرياضيات',
      qualification: 'MSc Mathematics, Teaching Certificate',
      qualificationAr: 'ماجستير الرياضيات، شهادة التدريس',
      experience: 5,
      salary: 5000,
      hireDate: new Date('2020-08-01'),
      isActive: true,
    }
  })

  console.log('✅ Created teacher:', teacher.name)

  // Create sample student
  const student = await prisma.student.upsert({
    where: { studentId: 'S001' },
    update: {},
    create: {
      studentId: 'S001',
      name: 'Sarah Johnson',
      nameAr: 'سارة جونسون',
      email: 'sarah.johnson@student.edudash.com',
      phone: '+1234567892',
      dateOfBirth: new Date('2007-03-20'),
      enrollmentDate: new Date('2023-09-01'),
      address: '789 Student Street',
      guardianName: 'Michael Johnson',
      guardianPhone: '+1234567893',
      guardianEmail: 'michael.johnson@parent.edudash.com',
      isActive: true,
    }
  })

  console.log('✅ Created student:', student.name)

  // Create sample enrollment
  const enrollment = await prisma.enrollment.upsert({
    where: { 
      studentId_courseId: {
        studentId: student.id,
        courseId: courses[0].id
      }
    },
    update: {},
    create: {
      studentId: student.id,
      courseId: courses[0].id,
      enrollmentDate: new Date('2024-09-01'),
      status: 'ACTIVE',
    }
  })

  console.log('✅ Created enrollment for:', student.name, 'in', courses[0].name)

  // Create sample payment
  const payment = await prisma.payment.upsert({
    where: { id: 'payment-1' },
    update: {},
    create: {
      id: 'payment-1',
      studentId: student.id,
      amount: 500,
      status: 'COMPLETED',
      paymentDate: new Date('2024-09-15'),
      paymentMethod: 'CASH',
      description: 'Course fee payment',
    }
  })

  console.log('✅ Created payment:', payment.amount, 'for', student.name)

  // Create some basic settings
  const settings = await Promise.all([
    prisma.setting.upsert({
      where: { key: 'site_name' },
      update: {},
      create: {
        key: 'site_name',
        value: 'EduDash Academy',
        valueAr: 'أكاديمية إدوداش',
        description: 'School name',
        category: 'general',
      }
    }),
    prisma.setting.upsert({
      where: { key: 'site_email' },
      update: {},
      create: {
        key: 'site_email',
        value: 'info@edudash.com',
        description: 'School contact email',
        category: 'general',
      }
    }),
    prisma.setting.upsert({
      where: { key: 'max_students_per_class' },
      update: {},
      create: {
        key: 'max_students_per_class',
        value: '30',
        description: 'Maximum students allowed per class',
        category: 'system',
        isSystem: true,
      }
    }),
  ])

  console.log('✅ Created settings:', settings.map(s => s.key))

  console.log('🎉 Database seed completed successfully!')
  console.log('')
  console.log('📧 Admin credentials:')
  console.log('   Email: admin@edudash.com')
  console.log('   Password: admin123')
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })