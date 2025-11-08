import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'

const bulkActionSchema = z.object({
  action: z.enum(['delete', 'activate', 'deactivate', 'export']),
  studentIds: z.array(z.string()).min(1, 'At least one student must be selected'),
})

// POST /api/students/bulk - Perform bulk operations on students
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permissions
    if (session.user.role !== 'ADMIN' && session.user.role !== 'STAFF') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { action, studentIds } = bulkActionSchema.parse(body)

    // Verify students exist
    const students = await prisma.student.findMany({
      where: { id: { in: studentIds } },
      select: { id: true, name: true, studentId: true }
    })

    if (students.length !== studentIds.length) {
      return NextResponse.json(
        { error: 'Some students not found' },
        { status: 404 }
      )
    }

     
    let result: any = {}

    switch (action) {
      case 'activate':
        result = await prisma.student.updateMany({
          where: { id: { in: studentIds } },
          data: { isActive: true }
        })
        break

      case 'deactivate':
        result = await prisma.student.updateMany({
          where: { id: { in: studentIds } },
          data: { isActive: false }
        })
        break

      case 'delete':
        // Only admins can delete
        if (session.user.role !== 'ADMIN') {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        // Check for students with related records
        const studentsWithRelations = await prisma.student.findMany({
          where: { id: { in: studentIds } },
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

        const canDelete = studentsWithRelations.filter(s => 
          s._count.enrollments === 0 && 
          s._count.payments === 0 && 
          s._count.documents === 0
        ).map(s => s.id)

        const cannotDelete = studentsWithRelations.filter(s => 
          s._count.enrollments > 0 || 
          s._count.payments > 0 || 
          s._count.documents > 0
        )

        // Delete students without relations
        if (canDelete.length > 0) {
          await prisma.student.deleteMany({
            where: { id: { in: canDelete } }
          })
        }

        // Deactivate students with relations
        if (cannotDelete.length > 0) {
          await prisma.student.updateMany({
            where: { id: { in: cannotDelete.map(s => s.id) } },
            data: { isActive: false }
          })
        }

        result = {
          deleted: canDelete.length,
          deactivated: cannotDelete.length,
          deactivatedStudents: cannotDelete.map(s => ({
            id: s.id,
            name: s.name,
            studentId: s.studentId,
            reason: 'Has related records'
          }))
        }
        break

      case 'export':
        const exportData = await prisma.student.findMany({
          where: { id: { in: studentIds } },
          include: {
            enrollments: {
              include: {
                course: {
                  select: {
                    name: true,
                    nameAr: true,
                    courseCode: true,
                  }
                }
              }
            },
            payments: {
              select: {
                amount: true,
                paymentDate: true,
                status: true,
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

        return NextResponse.json({
          message: 'Data exported successfully',
          data: exportData,
          count: exportData.length
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }

    return NextResponse.json({
      message: `Bulk ${action} completed successfully`,
      result,
      processedCount: students.length
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error in bulk operation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}