import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

// POST /api/students/import - Import students from CSV/Excel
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

    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Check file type
    const allowedTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type. Please upload a CSV or Excel file.' }, { status: 400 })
    }

    // Read file content
    const content = await file.text()
    const lines = content.split('\n').filter(line => line.trim())
    
    if (lines.length < 2) {
      return NextResponse.json({ error: 'File must contain at least a header row and one data row' }, { status: 400 })
    }

    // Parse CSV
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''))
    const requiredHeaders = ['firstName', 'lastName', 'email', 'phone', 'dateOfBirth']
    
    // Check for required headers
    const missingHeaders = requiredHeaders.filter(required => 
      !headers.some(header => header.toLowerCase() === required.toLowerCase())
    )
    
    if (missingHeaders.length > 0) {
      return NextResponse.json({ 
        error: `Missing required headers: ${missingHeaders.join(', ')}` 
      }, { status: 400 })
    }

    const results = {
      success: true,
      totalRows: lines.length - 1,
      successfulRows: 0,
       
      errors: [] as any[],
       
      data: [] as any[]
    }

    // Process each row
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''))
       
      const row: any = {}
      
      // Map values to headers
      headers.forEach((header, index) => {
        row[header] = values[index] || ''
      })

      try {
        // Validate required fields
        if (!row.firstName || !row.lastName || !row.email || !row.phone) {
          results.errors.push({
            row: i + 1,
            field: 'required',
            message: 'Missing required fields',
            value: row
          })
          continue
        }

        // Check if student already exists
        const existingStudent = await prisma.student.findFirst({
          where: {
            OR: [
              { email: row.email },
              { studentId: row.studentId }
            ]
          }
        })

        if (existingStudent) {
          results.errors.push({
            row: i + 1,
            field: 'duplicate',
            message: 'Student already exists',
            value: { email: row.email, studentId: row.studentId }
          })
          continue
        }

        // Generate student ID if not provided
        if (!row.studentId) {
          const year = new Date().getFullYear()
          const count = await prisma.student.count()
          row.studentId = `${year}${(count + 1).toString().padStart(4, '0')}`
        }

        // Create student
        const studentData = {
          studentId: row.studentId,
          name: `${row.firstName} ${row.lastName}`,
          nameAr: row.nameAr || row.name || `${row.firstName} ${row.lastName}`,
          email: row.email,
          phone: row.phone,
          dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : null,
          enrollmentDate: row.enrollmentDate ? new Date(row.enrollmentDate) : new Date(),
          address: row.address || '',
          addressAr: row.addressAr || row.address || '',
          nationality: row.nationality || '',
          nationalityAr: row.nationalityAr || row.nationality || '',
          guardianName: row.guardianName || '',
          guardianPhone: row.guardianPhone || '',
          guardianEmail: row.guardianEmail || '',
          feesStatus: row.feesStatus || 'PENDING',
          notes: row.notes || '',
          notesAr: row.notesAr || row.notes || '',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date()
        }

        const student = await prisma.student.create({
          data: studentData
        })

        results.data.push(student)
        results.successfulRows++

      } catch (error) {
        console.error('Error creating student:', error)
        results.errors.push({
          row: i + 1,
          field: 'database',
          message: 'Failed to create student',
          value: row
        })
      }
    }

    return NextResponse.json(results)

  } catch (error) {
    console.error('Import error:', error)
    return NextResponse.json(
      { error: 'Failed to process import' },
      { status: 500 }
    )
  }
}

// GET /api/students/import - Download import template
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // CSV template
    const template = [
      'firstName,lastName,email,phone,dateOfBirth,enrollmentDate,address,nationality,guardianName,guardianPhone,guardianEmail,feesStatus,notes',
      'John,Doe,john.doe@example.com,+1234567890,1995-01-15,2024-01-15,123 Main St,American,Jane Doe,+1234567891,jane.doe@example.com,PENDING,Sample student'
    ].join('\n')

    return new NextResponse(template, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="students_import_template.csv"'
      }
    })
  } catch (error) {
    console.error('Template download error:', error)
    return NextResponse.json(
      { error: 'Failed to generate template' },
      { status: 500 }
    )
  }
}