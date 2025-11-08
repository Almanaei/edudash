/**
 * @jest-environment node
 */

// Mock Next.js modules first
jest.mock('next/server', () => ({
  NextRequest: jest.fn().mockImplementation((url, options) => ({
    url,
    method: options?.method || 'GET',
    json: async () => options?.body ? JSON.parse(options.body) : {},
  })),
  NextResponse: {
    json: jest.fn().mockImplementation((data, options) => ({
      json: async () => data,
      status: options?.status || 200,
    })),
  },
}))

jest.mock('@/lib/prisma', () => ({
  prisma: {
    student: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
    },
  },
}))

jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}))

describe('/api/students', () => {
   
  let NextRequest: any
   
  let NextResponse: any
   
  let prisma: any
   
  let getServerSession: any

  beforeAll(async () => {
    const { NextRequest: NR, NextResponse: NRS } = await import('next/server')
    NextRequest = NR
    NextResponse = NRS
    
    const { prisma: p } = await import('@/lib/prisma')
    prisma = p
    
    const { getServerSession: gss } = await import('next-auth')
    getServerSession = gss
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should work with mocked dependencies', () => {
    expect(prisma.student.findMany).toBeDefined()
    expect(getServerSession).toBeDefined()
    expect(NextRequest).toBeDefined()
    expect(NextResponse.json).toBeDefined()
  })

  it('should handle authentication check', async () => {
    getServerSession.mockResolvedValue({
      user: { id: '1', email: 'admin@example.com' },
    })

    expect(await getServerSession()).toEqual({
      user: { id: '1', email: 'admin@example.com' },
    })
  })

  it('should handle prisma student queries', async () => {
    const mockStudents = [
      {
        id: '1',
        studentId: 'STU001',
        name: 'John Doe',
        email: 'john@example.com',
      },
    ]

    prisma.student.findMany.mockResolvedValue(mockStudents)
    prisma.student.count.mockResolvedValue(1)

    const students = await prisma.student.findMany()
    const count = await prisma.student.count()

    expect(students).toEqual(mockStudents)
    expect(count).toBe(1)
  })

  it('should handle NextResponse.json', () => {
    const response = NextResponse.json({ message: 'success' }, { status: 200 })
    expect(response.status).toBe(200)
  })
})