import { renderHook, act } from '@testing-library/react'
import { useStudents } from '../useStudents'

// Mock fetch
global.fetch = jest.fn()

const mockStudents = [
  {
    id: '1',
    studentId: 'STU001',
    name: 'John Doe',
    email: 'john@example.com',
    enrollmentDate: new Date(),
    feesStatus: 'PAID' as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '2',
    studentId: 'STU002', 
    name: 'Jane Smith',
    email: 'jane@example.com',
    enrollmentDate: new Date(),
    feesStatus: 'PENDING' as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
]

describe('useStudents', () => {
  beforeEach(() => {
    ;(fetch as jest.Mock).mockClear()
  })

  it('fetches students successfully', async () => {
    ;(fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        students: mockStudents,
        pagination: {
          page: 1,
          limit: 10,
          total: 2,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      }),
    })

    const { result } = renderHook(() => useStudents())

    expect(result.current.loading).toBe(false)
    expect(result.current.students).toEqual([])

    await act(async () => {
      await result.current.fetchStudents()
    })

    expect(result.current.loading).toBe(false)
    expect(result.current.students).toEqual(mockStudents)
    expect(result.current.error).toBe(null)
  })

  it('handles fetch error', async () => {
    ;(fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

    const { result } = renderHook(() => useStudents())

    await act(async () => {
      await result.current.fetchStudents()
    })

    expect(result.current.loading).toBe(false)
    expect(result.current.students).toEqual([])
    expect(result.current.error).toBe('Network error')
  })

  it('creates student successfully', async () => {
    const newStudent = {
      studentId: 'STU003',
      name: 'Bob Johnson',
      email: 'bob@example.com',
    }

    const createdStudent = {
      ...newStudent,
      id: '3',
      enrollmentDate: new Date(),
      feesStatus: 'PENDING' as const,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    ;(fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => createdStudent,
    })

    const { result } = renderHook(() => useStudents())

    const student = await act(async () => {
      return await result.current.createStudent(newStudent)
    })

    expect(student).toEqual(createdStudent)
    expect(result.current.students).toContain(createdStudent)
    expect(result.current.error).toBe(null)
  })

  it('handles create student error', async () => {
    const newStudent = {
      studentId: 'STU003',
      name: 'Bob Johnson',
      email: 'existing@example.com',
    }

    ;(fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Email already exists' }),
    })

    const { result } = renderHook(() => useStudents())

    const student = await act(async () => {
      return await result.current.createStudent(newStudent)
    })

    expect(student).toBe(null)
    expect(result.current.error).toBe('Email already exists')
  })

  it('updates student successfully', async () => {
    const studentId = '1'
    const updates = { name: 'John Updated' }
    const updatedStudent = { ...mockStudents[0], ...updates }

    ;(fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => updatedStudent,
    })

    const { result } = renderHook(() => useStudents())

    const student = await act(async () => {
      return await result.current.updateStudent(studentId, updates)
    })

    expect(student).toEqual(updatedStudent)
    expect(result.current.error).toBe(null)
  })

  it('deletes student successfully', async () => {
    const studentId = '1'

    ;(fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    })

    const { result } = renderHook(() => useStudents())

    const success = await act(async () => {
      return await result.current.deleteStudent(studentId)
    })

    expect(success).toBe(true)
    expect(result.current.error).toBe(null)
  })
})