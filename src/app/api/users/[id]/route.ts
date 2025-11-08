import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'STAFF']).optional(),
  languagePreference: z.enum(['en', 'ar']).optional(),
  permissions: z.array(z.string()).optional(),
})

export async function GET(
  request: NextRequest,
   
  context: any
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permissions
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email! },
      select: { role: true, id: true }
    })

    if (!currentUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Users can view their own profile, or admins can view any profile
    const canView = 
      currentUser.id === context.params?.id || 
      ['SUPER_ADMIN', 'ADMIN'].includes(currentUser.role)

    if (!canView) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id: context.params?.id },
      include: {
        permissions: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        _count: {
          select: {
            sessions: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({
      user: {
        ...user,
        accounts: undefined,
        sessions: undefined,
      }
    })
  } catch (error) {
    console.error('Error fetching user:', error)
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
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permissions
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email! },
      select: { role: true, id: true }
    })

    if (!currentUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const body = await request.json()
    const validatedData = updateUserSchema.parse(body)

    // Users can update their own profile (limited fields), or admins can update any profile
  const isOwnProfile = currentUser.id === context.params?.id
    const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(currentUser.role)

    if (!isOwnProfile && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Restrict what non-admins can update
     
    const updateData: any = {}
    
    if (isOwnProfile && !isAdmin) {
      // Users can only update their name and language preference
      if (validatedData.name) updateData.name = validatedData.name
      if (validatedData.languagePreference) updateData.languagePreference = validatedData.languagePreference
    } else if (isAdmin) {
      // Admins can update everything
      if (validatedData.name) updateData.name = validatedData.name
      if (validatedData.role) updateData.role = validatedData.role
      if (validatedData.languagePreference) updateData.languagePreference = validatedData.languagePreference
      
      if (validatedData.permissions !== undefined) {
        // Handle both permission IDs and names
        const permissionSet = await prisma.permission.findMany({
          where: {
            OR: [
              { id: { in: validatedData.permissions } },
              { name: { in: validatedData.permissions } }
            ]
          },
          select: { id: true }
        })
        
        updateData.permissions = {
          set: permissionSet.map(p => ({ id: p.id }))
        }
      }
    }

    // Prevent users from changing their own role or others' roles unless SUPER_ADMIN
    if (validatedData.role && currentUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Only super admins can change user roles' },
        { status: 403 }
      )
    }

    const user = await prisma.user.update({
      where: { id: context.params?.id },
      data: updateData,
      include: {
        permissions: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    })

    return NextResponse.json({
      user: {
        ...user,
        accounts: undefined,
        sessions: undefined,
      }
    })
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

    console.error('Error updating user:', error)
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
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_ADMIN can delete users
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email! },
      select: { role: true, id: true }
    })

    if (!currentUser || currentUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Prevent self-deletion
  if (currentUser.id === context.params?.id) {
      return NextResponse.json(
        { error: 'Cannot delete your own account' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: context.params?.id }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Delete user (this will cascade delete related records)
    await prisma.user.delete({
      where: { id: context.params?.id }
    })

    return NextResponse.json({ message: 'User deleted successfully' })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}