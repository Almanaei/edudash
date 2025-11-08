import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'

// Validation schemas
const studentCreateSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  name: z.string().min(1, 'Name is required'),
  nameAr: z.string().optional(),
  email: z.string().email('Invalid email format'),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  nationality: z.string().optional(),
  nationalityAr: z.string().optional(),
  guardianName: z.string().optional(),
  guardianPhone: z.string().optional(),
  guardianEmail: z.string().email().optional(),
  feesStatus: z.enum(['PAID', 'PENDING', 'OVERDUE', 'PARTIAL']).default('PENDING'),
  enrollmentDate: z.string().optional(),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
})

// GET /api/students - Get all students with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const include = searchParams.get('include') || ''

    const skip = (page - 1) * limit

    // Build where clause for filtering
     
    const where: any = {}
    
    if (search) {
      where.OR = [
        { studentId: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { nameAr: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (status) {
      where.feesStatus = status
    }

    // Build include object based on query parameter
     
    const includeOptions: any = {}
    
    if (include.includes('enrollments')) {
      includeOptions.enrollments = {
        include: {
          course: {
            select: {
              id: true,
              name: true,
              nameAr: true,
              fee: true,
            }
          }
        }
      }
    }

    if (include.includes('counts')) {
      includeOptions._count = {
        select: {
          enrollments: true,
          payments: true,
        }
      }
    }

    // Default includes if no specific include is requested
    if (!include) {
      includeOptions.enrollments = {
        include: {
          course: {
            select: {
              id: true,
              name: true,
              nameAr: true,
              fee: true,
            }
          }
        }
      }
      includeOptions._count = {
        select: {
          enrollments: true,
          payments: true,
        }
      }
    }

    // Get students with pagination
    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: includeOptions
      }),
      prisma.student.count({ where })
    ])

    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      }
    })

  } catch (error) {
    console.error('Error fetching students:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/students - Create a new student
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to create students
    if (session.user.role !== 'ADMIN' && session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = studentCreateSchema.parse(body)

    // Check if student ID already exists
    const existingStudent = await prisma.student.findUnique({
      where: { studentId: validatedData.studentId }
    })

    if (existingStudent) {
      return NextResponse.json(
        { error: 'Student ID already exists', fieldErrors: { studentId: 'Student ID already exists' } },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingEmail = await prisma.student.findUnique({
      where: { email: validatedData.email }
    })

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Email already exists', fieldErrors: { email: 'Email already exists' } },
        { status: 400 }
      )
    }

    // Create the student
    const student = await prisma.student.create({
      data: {
        ...validatedData,
        dateOfBirth: validatedData.dateOfBirth ? new Date(validatedData.dateOfBirth) : null,
        enrollmentDate: validatedData.enrollmentDate 
          ? new Date(validatedData.enrollmentDate) 
          : new Date(),
      },
      include: {
        enrollments: {
          include: {
            course: {
              select: {
                id: true,
                name: true,
                nameAr: true,
              }
            }
          }
        },
        _count: {
          select: {
            enrollments: true,
            payments: true,
          }
        }
      }
    })

    return NextResponse.json(student, { status: 201 })

  } catch (error) {
    if (error instanceof z.ZodError) {
      // Convert zod issues to a simple fieldErrors map: { fieldPath: message }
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

    console.error('Error creating student:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}