import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

export async function POST(
  request: NextRequest,
   
  context: any
) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const category = formData.get('category') as string;
    const description = formData.get('description') as string;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const isPublic = formData.get('isPublic') === 'true';
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const expiryDate = formData.get('expiryDate') as string;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB.' },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/gif',
      'text/plain',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type' },
        { status: 400 }
      );
    }

    // Create upload directory if it doesn't exist
  const uploadDir = join(process.cwd(), 'uploads', 'students', context.params?.id);
    await mkdir(uploadDir, { recursive: true });

    // Generate unique filename
    const fileExtension = file.name.split('.').pop();
    const uniqueFilename = `${randomUUID()}.${fileExtension}`;
    const filePath = join(uploadDir, uniqueFilename);

    // Write file to disk
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Save document record to database
    const document = await prisma.document.create({
      data: {
  studentId: context.params?.id,
        fileName: uniqueFilename,
        originalName: file.name,
        fileType: file.type,
        fileSize: file.size,
  url: `/uploads/students/${context.params?.id}/${uniqueFilename}`,
         
        documentType: category as any,
        description: description || undefined,
        uploadDate: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      document: {
        ...document,
        uploadDate: document.uploadDate,
      },
    });
  } catch (error) {
    console.error('Error uploading document:', error);
    return NextResponse.json(
      { error: 'Failed to upload document' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
   
  context: any
) {
  try {
    const documents = await prisma.document.findMany({
      where: {
        studentId: context.params?.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
       
      documents: documents.map((doc: any) => ({
        ...doc,
        uploadDate: doc.uploadDate,
      })),
    });
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
   
  context: any
) {
  try {
    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get('documentId');

    if (!documentId) {
      return NextResponse.json(
        { error: 'Document ID is required' },
        { status: 400 }
      );
    }

    // Soft delete - mark as deleted instead of actually deleting
    await prisma.document.delete({
      where: {
        id: documentId,
        studentId: context.params?.id,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting document:', error);
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
   
  context: any
) {
  try {
    const { documentId, updates } = await request.json();

    if (!documentId) {
      return NextResponse.json(
        { error: 'Document ID is required' },
        { status: 400 }
      );
    }

    const document = await prisma.document.update({
      where: {
        id: documentId,
        studentId: context.params?.id,
      },
      data: updates,
    });

    return NextResponse.json({
      success: true,
      document: {
        ...document,
        uploadDate: document.uploadDate,
      },
    });
  } catch (error) {
    console.error('Error updating document:', error);
    return NextResponse.json(
      { error: 'Failed to update document' },
      { status: 500 }
    );
  }
}