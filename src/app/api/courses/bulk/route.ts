import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const bulkActionSchema = z.object({
  action: z.enum(['activate', 'deactivate', 'delete', 'export']),
  courseIds: z.array(z.string()).min(1, 'At least one course must be selected'),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, courseIds } = bulkActionSchema.parse(body)

    switch (action) {
      case 'activate':
        await prisma.course.updateMany({
          where: { id: { in: courseIds } },
          data: { isActive: true },
        })
        return NextResponse.json({ 
          message: `${courseIds.length} courses activated successfully` 
        })

      case 'deactivate':
        await prisma.course.updateMany({
          where: { id: { in: courseIds } },
          data: { isActive: false },
        })
        return NextResponse.json({ 
          message: `${courseIds.length} courses deactivated successfully` 
        })

      case 'delete':
        // Check if any courses have enrollments
        const coursesWithEnrollments = await prisma.course.findMany({
          where: { 
            id: { in: courseIds },
            enrollments: { some: {} }
          },
          select: { id: true, name: true }
        })

        if (coursesWithEnrollments.length > 0) {
          return NextResponse.json(
            { 
              error: 'Some courses have active enrollments and cannot be deleted',
              coursesWithEnrollments: coursesWithEnrollments.map(c => c.name)
            },
            { status: 400 }
          )
        }

        await prisma.course.deleteMany({
          where: { id: { in: courseIds } },
        })
        return NextResponse.json({ 
          message: `${courseIds.length} courses deleted successfully` 
        })

      case 'export':
        const courses = await prisma.course.findMany({
          where: { id: { in: courseIds } },
          include: {
            teacher: {
              select: {
                name: true,
                nameAr: true,
                email: true,
              }
            },
            _count: {
              select: {
                enrollments: true,
              }
            }
          },
        })

        // Format data for export
        const exportData = courses.map(course => ({
          courseCode: course.courseCode,
          name: course.name,
          nameAr: course.nameAr,
          description: course.description,
          descriptionAr: course.descriptionAr,
          duration: course.duration,
          fee: course.fee,
          maxStudents: course.maxStudents,
          level: course.level,
          startDate: course.startDate,
          endDate: course.endDate,
          isActive: course.isActive,
          teacher: course.teacher ? `${course.teacher.name} (${course.teacher.email})` : 'Not assigned',
          teacherAr: course.teacher?.nameAr || 'غير مخصص',
          enrolledStudents: course._count.enrollments,
          createdAt: course.createdAt,
          updatedAt: course.updatedAt,
        }))

        return NextResponse.json({ 
          data: exportData,
          message: `${courseIds.length} courses exported successfully` 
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

    console.error('Error in bulk course operation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}