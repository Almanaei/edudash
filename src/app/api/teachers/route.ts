import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Teacher creation schema
const createTeacherSchema = z.object({
  employeeId: z.string().min(1, 'Employee ID is required'),
  name: z.string().min(1, 'English name is required'),
  nameAr: z.string().min(1, 'Arabic name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  avatar: z.string().optional(),
  specialization: z.string().min(1, 'English specialization is required'),
  specializationAr: z.string().min(1, 'Arabic specialization is required'),
  qualification: z.string().optional(),
  qualificationAr: z.string().optional(),
  experience: z.number().min(0, 'Experience must be non-negative').optional(),
  salary: z.number().min(0, 'Salary must be non-negative').optional(),
  hireDate: z.string().optional(),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  isActive: z.boolean().default(true),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
})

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
    const specialization = searchParams.get('specialization') || ''

    const skip = (page - 1) * limit

    // Build where clause
     
    const where: any = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nameAr: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { employeeId: { contains: search, mode: 'insensitive' } },
        { specialization: { contains: search, mode: 'insensitive' } },
        { specializationAr: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (status) {
      where.isActive = status === 'ACTIVE'
    }

    if (specialization) {
      where.OR = [
        { specialization: { contains: specialization, mode: 'insensitive' } },
        { specializationAr: { contains: specialization, mode: 'insensitive' } },
      ]
    }

    // Get teachers with relations
    const [teachers, total] = await Promise.all([
      prisma.teacher.findMany({
        where,
        skip,
        take: limit,
        include: {
          courses: {
            select: {
              id: true,
              name: true,
              nameAr: true,
              courseCode: true,
              isActive: true,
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
        orderBy: { createdAt: 'desc' },
      }),
      prisma.teacher.count({ where }),
    ])

    return NextResponse.json({
      teachers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching teachers:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = createTeacherSchema.parse(body)

    // Check if employee ID already exists
    const existingTeacher = await prisma.teacher.findUnique({
      where: { employeeId: validatedData.employeeId },
    })

    if (existingTeacher) {
      return NextResponse.json(
        { error: 'Employee ID already exists' },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingEmail = await prisma.teacher.findUnique({
      where: { email: validatedData.email },
    })

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 400 }
      )
    }

    // Create teacher
    const teacherData = {
      ...validatedData,
      hireDate: validatedData.hireDate ? new Date(validatedData.hireDate) : new Date(),
    }

    const teacher = await prisma.teacher.create({
      data: teacherData,
      include: {
        courses: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            courseCode: true,
            isActive: true,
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

    return NextResponse.json(teacher, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating teacher:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}