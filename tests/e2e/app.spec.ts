import { test, expect } from '@playwright/test'

test.describe('EduAdmin Pro E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the login page
    await page.goto('/auth/signin')
  })

  test('user can login and access dashboard', async ({ page }) => {
    // Mock authentication for testing
    await page.route('/api/auth/**', route => route.continue())
    
    // Fill login form
    await page.fill('[data-testid="email-input"]', 'admin@example.com')
    await page.fill('[data-testid="password-input"]', 'password123')
    
    // Click login button
    await page.click('[data-testid="login-button"]')
    
    // Wait for navigation to dashboard
    await page.waitForURL('/dashboard')
    
    // Verify dashboard elements are present
    await expect(page.locator('h1')).toContainText('Dashboard')
    await expect(page.locator('[data-testid="sidebar"]')).toBeVisible()
  })

  test('navigation works correctly', async ({ page }) => {
    // Assume user is logged in
    await page.goto('/dashboard')
    
    // Test navigation to students page
    await page.click('[data-testid="nav-students"]')
    await page.waitForURL('/dashboard/students')
    await expect(page.locator('h1')).toContainText('Students')
    
    // Test navigation to teachers page
    await page.click('[data-testid="nav-teachers"]')
    await page.waitForURL('/dashboard/teachers')
    await expect(page.locator('h1')).toContainText('Teachers')
    
    // Test navigation to courses page
    await page.click('[data-testid="nav-courses"]')
    await page.waitForURL('/dashboard/courses')
    await expect(page.locator('h1')).toContainText('Courses')
  })

  test('student management workflow', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Test creating a new student
    await page.click('[data-testid="add-student-button"]')
    await expect(page.locator('[data-testid="student-form-dialog"]')).toBeVisible()
    
    // Fill student form
    await page.fill('[data-testid="student-id-input"]', 'STU001')
    await page.fill('[data-testid="student-name-input"]', 'John Doe')
    await page.fill('[data-testid="student-email-input"]', 'john.doe@example.com')
    await page.fill('[data-testid="student-phone-input"]', '123-456-7890')
    
    // Submit form
    await page.click('[data-testid="submit-student-button"]')
    
    // Verify student appears in list
    await expect(page.locator('[data-testid="students-table"]')).toContainText('John Doe')
    
    // Test editing student
    await page.click('[data-testid="edit-student-STU001"]')
    await page.fill('[data-testid="student-name-input"]', 'John Smith')
    await page.click('[data-testid="submit-student-button"]')
    
    // Verify updated name
    await expect(page.locator('[data-testid="students-table"]')).toContainText('John Smith')
  })

  test('search and filtering works', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Test search functionality
    await page.fill('[data-testid="search-input"]', 'John')
    await page.waitForTimeout(500) // Wait for debounce
    
    // Verify filtered results
    const tableRows = page.locator('[data-testid="student-row"]')
    await expect(tableRows).toContainText('John')
    
    // Test status filter
    await page.selectOption('[data-testid="status-filter"]', 'active')
    await expect(tableRows.first()).toBeVisible()
    
    // Clear search
    await page.fill('[data-testid="search-input"]', '')
    await page.waitForTimeout(500)
  })

  test('theme switching works', async ({ page }) => {
    await page.goto('/dashboard')
    
    // Check initial theme (light)
    await expect(page.locator('html')).not.toHaveClass('dark')
    
    // Click theme toggle
    await page.click('[data-testid="theme-toggle"]')
    
    // Verify dark theme is applied
    await expect(page.locator('html')).toHaveClass('dark')
    
    // Toggle back to light
    await page.click('[data-testid="theme-toggle"]')
    await expect(page.locator('html')).not.toHaveClass('dark')
  })

  test('language switching works', async ({ page }) => {
    await page.goto('/dashboard')
    
    // Click language toggle
    await page.click('[data-testid="language-toggle"]')
    
    // Select Arabic
    await page.click('[data-testid="lang-ar"]')
    
    // Verify RTL is applied
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    
    // Switch back to English
    await page.click('[data-testid="language-toggle"]')
    await page.click('[data-testid="lang-en"]')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  })

  test('responsive design works on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/dashboard')
    
    // Verify mobile menu is present
    await expect(page.locator('[data-testid="mobile-menu-button"]')).toBeVisible()
    
    // Open mobile menu
    await page.click('[data-testid="mobile-menu-button"]')
    await expect(page.locator('[data-testid="mobile-nav"]')).toBeVisible()
    
    // Test navigation on mobile
    await page.click('[data-testid="mobile-nav-students"]')
    await page.waitForURL('/dashboard/students')
    
    // Verify content is responsive
    await expect(page.locator('[data-testid="students-table"]')).toBeVisible()
  })

  test('error handling works correctly', async ({ page }) => {
    // Mock API error
    await page.route('/api/students', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      })
    })
    
    await page.goto('/dashboard/students')
    
    // Verify error message is displayed
    await expect(page.locator('[data-testid="error-message"]')).toContainText('error')
    
    // Test retry functionality
    await page.click('[data-testid="retry-button"]')
  })

  test('loading states are displayed', async ({ page }) => {
    // Mock slow API response
    await page.route('/api/students', async route => {
      await page.waitForTimeout(2000)
      route.continue()
    })
    
    await page.goto('/dashboard/students')
    
    // Verify loading spinner is shown
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible()
    
    // Wait for loading to complete
    await expect(page.locator('[data-testid="loading-spinner"]')).not.toBeVisible()
    await expect(page.locator('[data-testid="students-table"]')).toBeVisible()
  })

  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Test tab navigation
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
    
    // Test Enter key activation
    await page.keyboard.press('Tab') // Navigate to button
    await page.keyboard.press('Enter') // Activate button
    
    // Test Escape key for modals
    await page.keyboard.press('Escape')
  })
})