import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const bulkActionSchema = z.object({
  action: z.enum(['activate', 'deactivate', 'delete', 'export']),
  teacherIds: z.array(z.string()).min(1, 'At least one teacher must be selected'),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, teacherIds } = bulkActionSchema.parse(body)

    switch (action) {
      case 'activate':
        await prisma.teacher.updateMany({
          where: { id: { in: teacherIds } },
          data: { isActive: true },
        })
        return NextResponse.json({ 
          message: `${teacherIds.length} teachers activated successfully` 
        })

      case 'deactivate':
        await prisma.teacher.updateMany({
          where: { id: { in: teacherIds } },
          data: { isActive: false },
        })
        return NextResponse.json({ 
          message: `${teacherIds.length} teachers deactivated successfully` 
        })

      case 'delete':
        // Check if any teachers have assigned courses
        const teachersWithCourses = await prisma.teacher.findMany({
          where: { 
            id: { in: teacherIds },
            courses: { some: {} }
          },
          select: { id: true, name: true }
        })

        if (teachersWithCourses.length > 0) {
          return NextResponse.json(
            { 
              error: 'Some teachers have assigned courses and cannot be deleted',
              teachersWithCourses: teachersWithCourses.map(t => t.name)
            },
            { status: 400 }
          )
        }

        await prisma.teacher.deleteMany({
          where: { id: { in: teacherIds } },
        })
        return NextResponse.json({ 
          message: `${teacherIds.length} teachers deleted successfully` 
        })

      case 'export':
        const teachers = await prisma.teacher.findMany({
          where: { id: { in: teacherIds } },
          include: {
            courses: {
              select: {
                name: true,
                nameAr: true,
                courseCode: true,
              }
            },
            _count: {
              select: {
                courses: true,
              }
            }
          },
        })

        // Format data for export
        const exportData = teachers.map(teacher => ({
          employeeId: teacher.employeeId,
          name: teacher.name,
          nameAr: teacher.nameAr,
          email: teacher.email,
          phone: teacher.phone,
          specialization: teacher.specialization,
          specializationAr: teacher.specializationAr,
          qualification: teacher.qualification,
          qualificationAr: teacher.qualificationAr,
          experience: teacher.experience,
          salary: teacher.salary,
          hireDate: teacher.hireDate,
          address: teacher.address,
          addressAr: teacher.addressAr,
          isActive: teacher.isActive,
          assignedCourses: teacher.courses.map(c => c.courseCode).join(', '),
          assignedCoursesAr: teacher.courses.map(c => c.nameAr).join('، '),
          totalCourses: teacher._count.courses,
          notes: teacher.notes,
          notesAr: teacher.notesAr,
          createdAt: teacher.createdAt,
          updatedAt: teacher.updatedAt,
        }))

        return NextResponse.json({ 
          data: exportData,
          message: `${teacherIds.length} teachers exported successfully` 
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error in bulk teacher operation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}