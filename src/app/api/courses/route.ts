import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Course creation schema
const createCourseSchema = z.object({
  name: z.string().min(1, 'English name is required'),
  nameAr: z.string().min(1, 'Arabic name is required'),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),
  courseCode: z.string().min(1, 'Course code is required'),
  duration: z.number().min(1, 'Duration must be at least 1'),
  fee: z.number().min(0, 'Fee must be non-negative'),
  maxStudents: z.number().min(1, 'Max students must be at least 1'),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).default('BEGINNER'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  schedule: z.string().optional(),
  isActive: z.boolean().default(true),
  teacherId: z.string().optional(),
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
    const instructorId = searchParams.get('instructorId') || ''

    const skip = (page - 1) * limit

    // Build where clause

    const where: any = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nameAr: { contains: search, mode: 'insensitive' } },
        { courseCode: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (status) {
      where.isActive = status === 'ACTIVE'
    }

    if (instructorId) {
      where.teacherId = instructorId
    }

    // Get courses with relations
    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        skip,
        take: limit,
        include: {
          teacher: {
            select: {
              id: true,
              name: true,
              nameAr: true,
              email: true,
            }
          },
          enrollments: {
            select: {
              id: true,
              student: {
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
            }
          }
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.course.count({ where }),
    ])

    return NextResponse.json({
      courses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching courses:', error)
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
    const validatedData = createCourseSchema.parse(body)

    // Check if course code already exists
    const existingCourse = await prisma.course.findUnique({
      where: { courseCode: validatedData.courseCode },
    })

    if (existingCourse) {
      return NextResponse.json(
        { error: 'Course code already exists' },
        { status: 400 }
      )
    }

    // Create course
    const course = await prisma.course.create({
      data: validatedData,
      include: {
        teacher: {
          select: {
            id: true,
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

    return NextResponse.json(course, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating course:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}