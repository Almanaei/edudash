import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function createTestUsers() {
  console.log('Creating test users...')

  // Create test users with different roles
  const testUsers = [
    {
      email: 'moderator@edudash.com',
      name: 'Jane Moderator',
      role: 'MODERATOR',
      permissions: ['teachers.read', 'students.read', 'courses.read', 'reports.read']
    },
    {
      email: 'staff@edudash.com',
      name: 'Bob Staff',
      role: 'STAFF',
      permissions: ['students.read', 'courses.read']
    },
    {
      email: 'admin2@edudash.com',
      name: 'Alice Admin',
      role: 'ADMIN',
      permissions: ['users.read', 'teachers.create', 'teachers.read', 'students.create', 'students.read']
    }
  ]

  for (const userData of testUsers) {
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {},
      create: {
        email: userData.email,
        name: userData.name,
        role: userData.role as any,
        languagePreference: 'en',
        permissions: {
          connect: userData.permissions.map(name => ({ name }))
        }
      },
      include: {
        permissions: true
      }
    })

    console.log(`✅ Created user: ${user.name} (${user.role}) with ${user.permissions.length} permissions`)
  }

  console.log('🎉 Test users created successfully!')
}

createTestUsers()
  .catch((e) => {
    console.error('❌ Error creating test users:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })