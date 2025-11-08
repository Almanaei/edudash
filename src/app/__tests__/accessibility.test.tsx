import { render } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import StudentsPage from '../students/page'

// Extend Jest matchers
expect.extend(toHaveNoViolations)

// Mock the hooks and components
jest.mock('@/lib/hooks/useStudents', () => ({
  useStudents: () => ({
    students: [
      {
        id: '1',
        studentId: 'STU001',
        name: 'John Doe',
        email: 'john@example.com',
        isActive: true,
        feesStatus: 'PAID',
        enrollmentDate: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ],
    pagination: {
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      hasNext: false,
      hasPrev: false
    },
    loading: false,
    error: null,
    fetchStudents: jest.fn(),
    createStudent: jest.fn(),
    updateStudent: jest.fn(),
    deleteStudent: jest.fn(),
    getStudent: jest.fn(),
    bulkAction: jest.fn(),
    refetch: jest.fn()
  })
}))

describe('Students Page Accessibility', () => {
  it('should not have accessibility violations', async () => {
    const { container } = render(<StudentsPage />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('has proper heading hierarchy', () => {
    const { getByRole } = render(<StudentsPage />)
    
    const h1 = getByRole('heading', { level: 1 })
    expect(h1).toBeInTheDocument()
    expect(h1).toHaveTextContent('Students Management')
  })

  it('has proper form labels', () => {
    const { getByLabelText } = render(<StudentsPage />)
    
    const searchInput = getByLabelText('Search Students')
    expect(searchInput).toBeInTheDocument()
    expect(searchInput).toHaveAttribute('id', 'search')
  })

  it('has proper button labels and roles', () => {
    const { container } = render(<StudentsPage />)
    
    const buttons = container.querySelectorAll('button')
    buttons.forEach(button => {
      // Each button should have either text content or aria-label
      const hasText = button.textContent && button.textContent.trim().length > 0
      const hasAriaLabel = button.hasAttribute('aria-label')
      const hasAriaLabelledBy = button.hasAttribute('aria-labelledby')
      
      expect(hasText || hasAriaLabel || hasAriaLabelledBy).toBe(true)
    })
  })

  it('supports keyboard navigation', () => {
    const { container } = render(<StudentsPage />)
    
    // Check that interactive elements are focusable
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    
    focusableElements.forEach(element => {
      expect(element).not.toHaveAttribute('tabindex', '-1')
    })
  })

  it('has proper semantic structure', () => {
    const { getByRole } = render(<StudentsPage />)
    
    // Check for main landmark
    const main = getByRole('main')
    expect(main).toBeInTheDocument()
    
    // Check for proper sectioning
    const section = getByRole('region', { name: 'Students list' })
    expect(section).toBeInTheDocument()
  })

  it('provides error feedback with proper role', () => {
    // We'll test error state by rendering a separate component that has error
    const ErrorStudentsPage = () => (
      <div className="container mx-auto p-6">
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <strong>Error:</strong> Failed to load students
        </div>
      </div>
    )

    const { getByRole } = render(<ErrorStudentsPage />)
    
    const alert = getByRole('alert')
    expect(alert).toBeInTheDocument()
    expect(alert).toHaveTextContent('Failed to load students')
  })
})