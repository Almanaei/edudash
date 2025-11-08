import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Teacher update schema
const updateTeacherSchema = z.object({
  employeeId: z.string().min(1, 'Employee ID is required').optional(),
  name: z.string().min(1, 'English name is required').optional(),
  nameAr: z.string().min(1, 'Arabic name is required').optional(),
  email: z.string().email('Valid email is required').optional(),
  phone: z.string().optional(),
  avatar: z.string().optional(),
  specialization: z.string().min(1, 'English specialization is required').optional(),
  specializationAr: z.string().min(1, 'Arabic specialization is required').optional(),
  qualification: z.string().optional(),
  qualificationAr: z.string().optional(),
  experience: z.number().min(0, 'Experience must be non-negative').optional(),
  salary: z.number().min(0, 'Salary must be non-negative').optional(),
  hireDate: z.string().optional(),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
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

    const teacher = await prisma.teacher.findUnique({
      where: { id: context.params?.id },
      include: {
        courses: {
          include: {
            _count: {
              select: {
                enrollments: true,
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            courses: true,
          }
        }
      },
    })

    if (!teacher) {
      return NextResponse.json({ error: 'Teacher not found' }, { status: 404 })
    }

    return NextResponse.json(teacher)
  } catch (error) {
    console.error('Error fetching teacher:', error)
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
    const validatedData = updateTeacherSchema.parse(body)

    // Check if teacher exists
    const existingTeacher = await prisma.teacher.findUnique({
      where: { id: context.params?.id },
    })

    if (!existingTeacher) {
      return NextResponse.json({ error: 'Teacher not found' }, { status: 404 })
    }

    // If employeeId is being updated, check for uniqueness
    if (validatedData.employeeId && validatedData.employeeId !== existingTeacher.employeeId) {
      const teacherWithSameEmployeeId = await prisma.teacher.findUnique({
        where: { employeeId: validatedData.employeeId },
      })

      if (teacherWithSameEmployeeId) {
        return NextResponse.json(
          { error: 'Employee ID already exists' },
          { status: 400 }
        )
      }
    }

    // If email is being updated, check for uniqueness
    if (validatedData.email && validatedData.email !== existingTeacher.email) {
      const teacherWithSameEmail = await prisma.teacher.findUnique({
        where: { email: validatedData.email },
      })

      if (teacherWithSameEmail) {
        return NextResponse.json(
          { error: 'Email already exists' },
          { status: 400 }
        )
      }
    }

    // Prepare update data
    const updateData = {
      ...validatedData,
      hireDate: validatedData.hireDate ? new Date(validatedData.hireDate) : undefined,
    }

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key as keyof typeof updateData] === undefined) {
        delete updateData[key as keyof typeof updateData]
      }
    })

    // Update teacher
    const teacher = await prisma.teacher.update({
      where: { id: context.params?.id },
      data: updateData,
      include: {
        courses: {
          include: {
            _count: {
              select: {
                enrollments: true,
              }
            }
          }
        },
        _count: {
          select: {
            courses: true,
          }
        }
      },
    })

    return NextResponse.json(teacher)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating teacher:', error)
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

    // Check if teacher exists
    const existingTeacher = await prisma.teacher.findUnique({
      where: { id: context.params?.id },
      include: {
        _count: {
          select: {
            courses: true,
          }
        }
      },
    })

    if (!existingTeacher) {
      return NextResponse.json({ error: 'Teacher not found' }, { status: 404 })
    }

    // Check if teacher has assigned courses
    if (existingTeacher._count.courses > 0) {
      return NextResponse.json(
        { error: 'Cannot delete teacher with assigned courses' },
        { status: 400 }
      )
    }

    // Delete teacher
    await prisma.teacher.delete({
      where: { id: context.params?.id },
    })

    return NextResponse.json({ message: 'Teacher deleted successfully' })
  } catch (error) {
    console.error('Error deleting teacher:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}