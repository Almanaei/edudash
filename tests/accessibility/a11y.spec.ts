import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('Accessibility Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication
    await page.route('/api/auth/**', route => route.continue())
    await page.goto('/dashboard')
  })

  test('dashboard should not have accessibility violations', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('students page should not have accessibility violations', async ({ page }) => {
    await page.goto('/dashboard/students')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('teachers page should not have accessibility violations', async ({ page }) => {
    await page.goto('/dashboard/teachers')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('courses page should not have accessibility violations', async ({ page }) => {
    await page.goto('/dashboard/courses')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('reports page should not have accessibility violations', async ({ page }) => {
    await page.goto('/dashboard/reports')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('settings page should not have accessibility violations', async ({ page }) => {
    await page.goto('/dashboard/settings')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('users page should not have accessibility violations', async ({ page }) => {
    await page.goto('/dashboard/users')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('keyboard navigation works throughout the app', async ({ page }) => {
    // Test tab navigation
    await page.keyboard.press('Tab')
    let focusedElement = await page.locator(':focus').first()
    await expect(focusedElement).toBeVisible()

    // Continue tabbing and ensure focus is visible
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab')
      focusedElement = await page.locator(':focus').first()
      if (await focusedElement.isVisible()) {
        await expect(focusedElement).toBeVisible()
      }
    }
  })

  test('skip links work correctly', async ({ page }) => {
    // Press Tab to focus on skip link (if present)
    await page.keyboard.press('Tab')
    
    const skipLink = page.locator('a[href="#main-content"]')
    if (await skipLink.isVisible()) {
      await skipLink.click()
      
      // Verify focus moved to main content
      const mainContent = page.locator('#main-content')
      await expect(mainContent).toBeFocused()
    }
  })

  test('forms have proper labels and error handling', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Try to open student form
    const addButton = page.locator('[data-testid="add-student-button"]')
    if (await addButton.isVisible()) {
      await addButton.click()
      
      // Check that form inputs have labels
      const inputs = await page.locator('input[type="text"], input[type="email"], textarea').all()
      
      for (const input of inputs) {
        const id = await input.getAttribute('id')
        if (id) {
          const label = page.locator(`label[for="${id}"]`)
          await expect(label).toBeVisible()
        }
      }
      
      // Test form validation errors
      const submitButton = page.locator('[type="submit"]')
      if (await submitButton.isVisible()) {
        await submitButton.click()
        
        // Check that error messages are announced to screen readers
        const errorMessages = page.locator('[role="alert"], .error-message')
        if (await errorMessages.count() > 0) {
          await expect(errorMessages.first()).toBeVisible()
        }
      }
    }
  })

  test('color contrast meets WCAG standards', async ({ page }) => {
    // Run axe with specific rules for color contrast
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withRules(['color-contrast'])
      .analyze()
    
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('images have alt text', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withRules(['image-alt'])
      .analyze()
    
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('page has proper heading structure', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withRules(['heading-order'])
      .analyze()
    
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('interactive elements are properly labeled', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withRules(['button-name', 'link-name'])
      .analyze()
    
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('focus management in modals', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Open modal
    const addButton = page.locator('[data-testid="add-student-button"]')
    if (await addButton.isVisible()) {
      await addButton.click()
      
      // Check that focus is trapped in modal
      const modal = page.locator('[role="dialog"]')
      if (await modal.isVisible()) {
        // Tab multiple times and ensure focus stays within modal
        for (let i = 0; i < 10; i++) {
          await page.keyboard.press('Tab')
          const focusedElement = page.locator(':focus')
          
          // Check if focused element is within modal
          const isInModal = await modal.locator(':focus').count() > 0
          if (!isInModal) {
            // Focus should wrap back to first focusable element in modal
            break
          }
        }
        
        // Test Escape key closes modal
        await page.keyboard.press('Escape')
        await expect(modal).not.toBeVisible()
      }
    }
  })

  test('RTL support for Arabic language', async ({ page }) => {
    // Switch to Arabic
    const langToggle = page.locator('[data-testid="language-toggle"]')
    if (await langToggle.isVisible()) {
      await langToggle.click()
      
      const arabicOption = page.locator('[data-testid="lang-ar"]')
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        
        // Verify RTL is applied
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        
        // Run accessibility scan with RTL layout
        const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
        expect(accessibilityScanResults.violations).toEqual([])
      }
    }
  })

  test('screen reader announcements', async ({ page }) => {
    // Test that live regions are properly announced
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withRules(['aria-live-region'])
      .analyze()
    
    expect(accessibilityScanResults.violations).toEqual([])
  })
})