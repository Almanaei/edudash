import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Course update schema
const updateCourseSchema = z.object({
  name: z.string().min(1, 'English name is required').optional(),
  nameAr: z.string().min(1, 'Arabic name is required').optional(),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),
  courseCode: z.string().min(1, 'Course code is required').optional(),
  duration: z.number().min(1, 'Duration must be at least 1').optional(),
  fee: z.number().min(0, 'Fee must be non-negative').optional(),
  maxStudents: z.number().min(1, 'Max students must be at least 1').optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  schedule: z.string().optional(),
  isActive: z.boolean().optional(),
  teacherId: z.string().nullable().optional(),
})

export async function GET(
  request: NextRequest,
   
  context: any
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const course = await prisma.course.findUnique({
      where: { id: context.params?.id },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            email: true,
            employeeId: true,
            specialization: true,
            specializationAr: true,
          }
        },
        enrollments: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                nameAr: true,
                email: true,
                studentId: true,
              }
            }
          },
          orderBy: { enrollmentDate: 'desc' }
        },
        _count: {
          select: {
            enrollments: true,
          }
        }
      },
    })

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    return NextResponse.json(course)
  } catch (error) {
    console.error('Error fetching course:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
   
  context: any
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = updateCourseSchema.parse(body)

    // Check if course exists
    const existingCourse = await prisma.course.findUnique({
      where: { id: context.params?.id },
    })

    if (!existingCourse) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    // If courseCode is being updated, check for uniqueness
    if (validatedData.courseCode && validatedData.courseCode !== existingCourse.courseCode) {
      const courseWithSameCode = await prisma.course.findUnique({
        where: { courseCode: validatedData.courseCode },
      })

      if (courseWithSameCode) {
        return NextResponse.json(
          { error: 'Course code already exists' },
          { status: 400 }
        )
      }
    }

    // Update course
    const course = await prisma.course.update({
      where: { id: context.params?.id },
      data: validatedData,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            email: true,
            employeeId: true,
            specialization: true,
            specializationAr: true,
          }
        },
        _count: {
          select: {
            enrollments: true,
          }
        }
      },
    })

    return NextResponse.json(course)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating course:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
   
  context: any
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if course exists
    const existingCourse = await prisma.course.findUnique({
      where: { id: context.params?.id },
      include: {
        _count: {
          select: {
            enrollments: true,
          }
        }
      },
    })

    if (!existingCourse) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    // Check if course has active enrollments
    if (existingCourse._count.enrollments > 0) {
      return NextResponse.json(
        { error: 'Cannot delete course with active enrollments' },
        { status: 400 }
      )
    }

    // Delete course
    await prisma.course.delete({
      where: { id: context.params?.id },
    })

    return NextResponse.json({ message: 'Course deleted successfully' })
  } catch (error) {
    console.error('Error deleting course:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}