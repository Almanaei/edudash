import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/students/for-payments - Get students for payment forms (no auth required for internal use)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeEnrollments = searchParams.get('include')?.includes('enrollments')

    const students = await prisma.student.findMany({
      where: {
        isActive: true
      },
      select: {
        id: true,
        studentId: true,
        name: true,
        nameAr: true,
        email: true,
        phone: true,
        feesStatus: true,
        enrollments: includeEnrollments ? {
          include: {
            course: {
              select: {
                id: true,
                name: true,
                nameAr: true,
                fee: true
              }
            }
          }
        } : false
      },
      orderBy: {
        name: 'asc'
      },
      take: 50 // Limit for performance
    })

    return NextResponse.json(students)
  } catch (error) {
    console.error('Students API Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch students' },
      { status: 500 }
    )
  }
}