import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function getStudentId() {
  try {
    const students = await prisma.student.findMany({
      take: 1,
      select: { id: true, studentId: true, name: true }
    })
    
    if (students.length > 0) {
      console.log('First student found:')
      console.log(`ID: ${students[0].id}`)
      console.log(`Student ID: ${students[0].studentId}`)
      console.log(`Name: ${students[0].name}`)
    } else {
      console.log('No students found')
    }
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

getStudentId()