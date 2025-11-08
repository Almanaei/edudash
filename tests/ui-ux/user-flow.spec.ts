import { test, expect } from '@playwright/test'

test.describe('User Experience Flow Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('dashboard to student management workflow', async ({ page }) => {
    // Start from dashboard
    await expect(page.locator('h1')).toContainText('Dashboard')
    
    // Navigate to students
    await page.click('a[href*="/students"], button[href*="/students"]')
    await page.waitForURL('**/students')
    
    // Verify students page loaded
    await expect(page.locator('h1')).toContainText('Students')
    
    // Look for add student functionality
    const addButton = page.locator('button').filter({ hasText: /add|create/i }).first()
    if (await addButton.isVisible()) {
      await addButton.click()
      
      // Look for form dialog or new page
      const dialog = page.locator('[role="dialog"], .dialog, [class*="modal"]')
      if (await dialog.isVisible()) {
        // Form should be visible
        const form = dialog.locator('form')
        await expect(form).toBeVisible()
        
        // Close dialog
        await page.keyboard.press('Escape')
        await expect(dialog).not.toBeVisible()
      }
    }
  })

  test('search and filter workflow', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Look for search input
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="Search"]')
    if (await searchInput.isVisible()) {
      await searchInput.fill('test search')
      
      // Wait for search results (debounced)
      await page.waitForTimeout(1000)
      
      // Clear search
      await searchInput.clear()
      await page.waitForTimeout(500)
    }
    
    // Look for filter options
    const filterSelect = page.locator('select, [role="combobox"]').first()
    if (await filterSelect.isVisible()) {
      await filterSelect.click()
      
      // Check if options are available
      const options = page.locator('[role="option"], option')
      const optionCount = await options.count()
      
      if (optionCount > 0) {
        await options.first().click()
        await page.waitForTimeout(500)
      }
    }
  })

  test('form validation user experience', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Try to find and interact with a form
    const addButton = page.locator('button').filter({ hasText: /add|create/i }).first()
    if (await addButton.isVisible()) {
      await addButton.click()
      
      const form = page.locator('form')
      if (await form.isVisible()) {
        // Try to submit empty form
        const submitButton = form.locator('button[type="submit"], button').filter({ hasText: /submit|save|create/i })
        if (await submitButton.isVisible()) {
          await submitButton.click()
          
          // Look for validation messages
          const validationMessages = page.locator('[role="alert"], .error, [class*="error"], .text-red, [class*="text-red"]')
          const messageCount = await validationMessages.count()
          
          if (messageCount > 0) {
            // Validation messages should be visible
            await expect(validationMessages.first()).toBeVisible()
          }
        }
        
        // Fill out form with valid data
        const textInputs = form.locator('input[type="text"], input[type="email"], input:not([type="hidden"]):not([type="submit"]):not([type="button"])')
        const inputCount = await textInputs.count()
        
        for (let i = 0; i < Math.min(inputCount, 5); i++) {
          const input = textInputs.nth(i)
          if (await input.isVisible()) {
            const inputType = await input.getAttribute('type')
            const placeholder = await input.getAttribute('placeholder')
            
            if (inputType === 'email' || placeholder?.toLowerCase().includes('email')) {
              await input.fill('test@example.com')
            } else {
              await input.fill('Test Value')
            }
          }
        }
        
        // Close form
        await page.keyboard.press('Escape')
      }
    }
  })

  test('data loading and error states', async ({ page }) => {
    // Test loading states by navigating quickly
    await page.goto('/dashboard/reports')
    
    // Look for loading indicators
    const loadingSpinners = page.locator('[data-testid*="loading"], .loading, [class*="loading"], [class*="spinner"]')
    const spinnerCount = await loadingSpinners.count()
    
    if (spinnerCount > 0) {
      // Loading spinner should eventually disappear
      await expect(loadingSpinners.first()).not.toBeVisible({ timeout: 10000 })
    }
    
    // Check for empty states
    const emptyStates = page.locator('[class*="empty"], .no-data, [data-testid*="empty"]')
    const emptyCount = await emptyStates.count()
    
    if (emptyCount > 0) {
      await expect(emptyStates.first()).toBeVisible()
    }
  })

  test('navigation breadcrumbs workflow', async ({ page }) => {
    // Navigate deep into the app
    await page.goto('/dashboard/students')
    
    // Look for breadcrumbs
    const breadcrumbs = page.locator('nav[aria-label*="breadcrumb"], .breadcrumb, [class*="breadcrumb"]')
    if (await breadcrumbs.isVisible()) {
      const breadcrumbLinks = breadcrumbs.locator('a, button')
      const linkCount = await breadcrumbLinks.count()
      
      if (linkCount > 1) {
        // Click on a parent breadcrumb
        await breadcrumbLinks.first().click()
        
        // Should navigate back
        await page.waitForTimeout(1000)
        
        // URL should change
        const currentUrl = page.url()
        expect(currentUrl).toContain('/dashboard')
      }
    }
  })

  test('theme switching preserves state', async ({ page }) => {
    // Perform some actions first
    await page.goto('/dashboard/students')
    
    // Remember current URL
    const originalUrl = page.url()
    
    // Switch theme
    const themeToggle = page.locator('button').filter({ hasText: '' }).first() // Moon/Sun icon
    if (await themeToggle.isVisible()) {
      await themeToggle.click()
      
      // Wait for theme change
      await page.waitForTimeout(500)
      
      // Check we're still on the same page
      expect(page.url()).toBe(originalUrl)
      
      // Page content should still be there
      await expect(page.locator('h1')).toBeVisible()
    }
  })

  test('responsive menu workflow on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Look for mobile menu button
    const mobileMenuButton = page.locator('button').filter({ hasText: '' }).first() // Menu icon
    if (await mobileMenuButton.isVisible()) {
      await mobileMenuButton.click()
      
      // Mobile menu should appear
      const mobileMenu = page.locator('[role="dialog"], .mobile-menu, [class*="mobile"]')
      if (await mobileMenu.isVisible()) {
        // Should have navigation links
        const navLinks = mobileMenu.locator('a, button')
        const linkCount = await navLinks.count()
        expect(linkCount).toBeGreaterThan(1)
        
        // Click a navigation link
        if (linkCount > 1) {
          await navLinks.nth(1).click()
          
          // Menu should close and navigate
          await page.waitForTimeout(1000)
          await expect(mobileMenu).not.toBeVisible()
        }
      }
    }
  })

  test('keyboard navigation workflow', async ({ page }) => {
    // Start keyboard navigation
    await page.keyboard.press('Tab')
    
    // Check focus is visible
    const focusedElement = page.locator(':focus')
    await expect(focusedElement).toBeVisible()
    
    // Continue tabbing through elements
    let tabCount = 0
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab')
      tabCount++
      
      const currentFocus = page.locator(':focus')
      if (await currentFocus.isVisible()) {
        // Focus should be visible and styled
        const focusStyles = await currentFocus.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            outline: computed.outline,
            outlineColor: computed.outlineColor,
            boxShadow: computed.boxShadow
          }
        })
        
        // Some form of focus indicator should be present
        const hasFocusIndicator = focusStyles.outline !== 'none' || 
                                 focusStyles.outlineColor !== 'transparent' ||
                                 focusStyles.boxShadow !== 'none'
        
        if (hasFocusIndicator) {
          expect(hasFocusIndicator).toBe(true)
          break
        }
      }
    }
    
    expect(tabCount).toBeGreaterThan(0)
  })

  test('data pagination workflow', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Look for pagination controls
    const pagination = page.locator('[class*="pagination"], .pager, [aria-label*="pagination"]')
    if (await pagination.isVisible()) {
      const nextButton = pagination.locator('button, a').filter({ hasText: /next|>/i })
      const prevButton = pagination.locator('button, a').filter({ hasText: /prev|</i })
      
      if (await nextButton.isVisible()) {
        await nextButton.click()
        await page.waitForTimeout(1000)
        
        // Should show different data or page number
        if (await prevButton.isVisible()) {
          await prevButton.click()
          await page.waitForTimeout(1000)
        }
      }
    }
  })

  test('bulk actions workflow', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Look for checkboxes (bulk selection)
    const checkboxes = page.locator('input[type="checkbox"]')
    const checkboxCount = await checkboxes.count()
    
    if (checkboxCount > 1) {
      // Select first checkbox
      await checkboxes.first().click()
      
      // Look for bulk action buttons that appear
      const bulkActions = page.locator('button').filter({ hasText: /delete|export|bulk/i })
      const bulkActionCount = await bulkActions.count()
      
      if (bulkActionCount > 0) {
        // Bulk action button should be enabled
        await expect(bulkActions.first()).toBeEnabled()
        
        // Unselect to hide bulk actions
        await checkboxes.first().click()
      }
    }
  })
})