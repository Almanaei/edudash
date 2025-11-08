import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'

// Validation schema for updates
const studentUpdateSchema = z.object({
  studentId: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  nameAr: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  nationality: z.string().optional(),
  nationalityAr: z.string().optional(),
  guardianName: z.string().optional(),
  guardianPhone: z.string().optional(),
  guardianEmail: z.string().email().optional(),
  feesStatus: z.enum(['PAID', 'PENDING', 'OVERDUE', 'PARTIAL']).optional(),
  enrollmentDate: z.string().optional(),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
})

// GET /api/students/[id] - Get a single student
export async function GET(
  request: NextRequest,
   
  context: any
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const student = await prisma.student.findUnique({
      where: { id: context.params?.id },
      include: {
        enrollments: {
          include: {
            course: {
              select: {
                id: true,
                name: true,
                nameAr: true,
                courseCode: true,
                fee: true,
              }
            }
          },
          orderBy: { enrollmentDate: 'desc' }
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        documents: {
          orderBy: { uploadDate: 'desc' }
        },
        _count: {
          select: {
            enrollments: true,
            payments: true,
            documents: true,
          }
        }
      }
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    return NextResponse.json(student)

  } catch (error) {
    console.error('Error fetching student:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/students/[id] - Update a student
export async function PUT(
  request: NextRequest,
   
  context: any
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to update students
    if (session.user.role !== 'ADMIN' && session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Check if student exists
    const existingStudent = await prisma.student.findUnique({
      where: { id: context.params?.id }
    })

    if (!existingStudent) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    const body = await request.json()
    const validatedData = studentUpdateSchema.parse(body)

    // Check for duplicate student ID if it's being updated
    if (validatedData.studentId && validatedData.studentId !== existingStudent.studentId) {
      const duplicateStudentId = await prisma.student.findUnique({
        where: { studentId: validatedData.studentId }
      })

      if (duplicateStudentId) {
        return NextResponse.json(
          { error: 'Student ID already exists', fieldErrors: { studentId: 'Student ID already exists' } },
          { status: 400 }
        )
      }
    }

    // Check for duplicate email if it's being updated
    if (validatedData.email && validatedData.email !== existingStudent.email) {
      const duplicateEmail = await prisma.student.findUnique({
        where: { email: validatedData.email }
      })

      if (duplicateEmail) {
        return NextResponse.json(
          { error: 'Email already exists', fieldErrors: { email: 'Email already exists' } },
          { status: 400 }
        )
      }
    }

    // Prepare update data
     
    const updateData: any = { ...validatedData }
    
    if (validatedData.dateOfBirth) {
      updateData.dateOfBirth = new Date(validatedData.dateOfBirth)
    }
    
    if (validatedData.enrollmentDate) {
      updateData.enrollmentDate = new Date(validatedData.enrollmentDate)
    }

    // Update the student
    const updatedStudent = await prisma.student.update({
  where: { id: context.params?.id },
      data: updateData,
      include: {
        enrollments: {
          include: {
            course: {
              select: {
                id: true,
                name: true,
                nameAr: true,
                courseCode: true,
              }
            }
          }
        },
        _count: {
          select: {
            enrollments: true,
            payments: true,
            documents: true,
          }
        }
      }
    })

    return NextResponse.json(updatedStudent)

  } catch (error) {
    if (error instanceof z.ZodError) {
      const fieldErrors: Record<string, string> = {}
      error.issues.forEach((issue) => {
        const path = Array.isArray(issue.path) ? issue.path.join('.') : String(issue.path)
        fieldErrors[path] = issue.message
      })

      return NextResponse.json(
        { error: 'Validation error', details: error.issues, fieldErrors },
        { status: 400 }
      )
    }

    console.error('Error updating student:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/students/[id] - Delete a student
export async function DELETE(
  request: NextRequest,
   
  context: any
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only admins can delete students
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Check if student exists
    const existingStudent = await prisma.student.findUnique({
      where: { id: context.params?.id },
      include: {
        _count: {
          select: {
            enrollments: true,
            payments: true,
            documents: true,
          }
        }
      }
    })

    if (!existingStudent) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    // Check if student has related records
    const hasRelatedRecords = existingStudent._count.enrollments > 0 || 
                              existingStudent._count.payments > 0 || 
                              existingStudent._count.documents > 0

    if (hasRelatedRecords) {
      // Instead of hard delete, update status to INACTIVE
      const updatedStudent = await prisma.student.update({
        where: { id: context.params?.id },
        data: { isActive: false }
      })

      return NextResponse.json({
        message: 'Student deactivated due to existing related records',
        student: updatedStudent
      })
    }

    // Hard delete if no related records
    await prisma.student.delete({
      where: { id: context.params?.id }
    })

    return NextResponse.json({
      message: 'Student deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting student:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}