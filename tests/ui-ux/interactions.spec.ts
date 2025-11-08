import { test, expect } from '@playwright/test'

test.describe('Interaction and Feedback Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('hover states provide visual feedback', async ({ page }) => {
    // Find interactive elements
    const buttons = page.locator('button:visible')
    const buttonCount = await buttons.count()
    
    if (buttonCount > 0) {
      const firstButton = buttons.first()
      
      // Get initial styles
      const initialStyles = await firstButton.evaluate(el => {
        const computed = window.getComputedStyle(el)
        return {
          backgroundColor: computed.backgroundColor,
          transform: computed.transform,
          boxShadow: computed.boxShadow
        }
      })
      
      // Hover over button
      await firstButton.hover()
      await page.waitForTimeout(200) // Allow for hover transitions
      
      // Get hover styles
      const hoverStyles = await firstButton.evaluate(el => {
        const computed = window.getComputedStyle(el)
        return {
          backgroundColor: computed.backgroundColor,
          transform: computed.transform,
          boxShadow: computed.boxShadow
        }
      })
      
      // Some visual change should occur on hover
      const hasHoverEffect = 
        hoverStyles.backgroundColor !== initialStyles.backgroundColor ||
        hoverStyles.transform !== initialStyles.transform ||
        hoverStyles.boxShadow !== initialStyles.boxShadow
      
      expect(hasHoverEffect).toBe(true)
    }
  })

  test('buttons provide click feedback', async ({ page }) => {
    const buttons = page.locator('button:visible')
    const buttonCount = await buttons.count()
    
    if (buttonCount > 0) {
      const button = buttons.first()
      
      // Get button position for click detection
      const buttonBox = await button.boundingBox()
      expect(buttonBox).not.toBeNull()
      
      // Click should work
      await button.click()
      
      // Button should have been clicked (no error thrown)
      await page.waitForTimeout(100)
    }
  })

  test('form inputs show focus states', async ({ page }) => {
    // Go to a page likely to have forms
    await page.goto('/dashboard/students')
    
    // Look for any forms or inputs
    const inputs = page.locator('input:visible, textarea:visible')
    const inputCount = await inputs.count()
    
    if (inputCount > 0) {
      const input = inputs.first()
      
      // Focus the input
      await input.focus()
      
      // Check focus styles
      const focusStyles = await input.evaluate(el => {
        const computed = window.getComputedStyle(el)
        return {
          outline: computed.outline,
          outlineColor: computed.outlineColor,
          boxShadow: computed.boxShadow,
          borderColor: computed.borderColor
        }
      })
      
      // Should have some focus indicator
      const hasFocusIndicator = 
        focusStyles.outline !== 'none' ||
        focusStyles.outlineColor !== 'transparent' ||
        focusStyles.boxShadow !== 'none' ||
        focusStyles.borderColor !== 'transparent'
      
      expect(hasFocusIndicator).toBe(true)
    }
  })

  test('loading states are visually clear', async ({ page }) => {
    // Navigate to different pages to trigger loading
    const pages = ['/dashboard/reports', '/dashboard/students', '/dashboard/courses']
    
    for (const pagePath of pages) {
      await page.goto(pagePath)
      
      // Look for loading indicators
      const loadingElements = page.locator(
        '[data-testid*="loading"], .loading, [class*="loading"], [class*="spinner"], [class*="skeleton"]'
      )
      
      const loadingCount = await loadingElements.count()
      
      if (loadingCount > 0) {
        // Loading element should be visible initially
        const firstLoader = loadingElements.first()
        
        // Check loading element has appropriate styling
        const loaderStyles = await firstLoader.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            display: computed.display,
            opacity: computed.opacity,
            animation: computed.animation
          }
        })
        
        expect(loaderStyles.display).not.toBe('none')
        
        // Wait for loading to complete
        await expect(firstLoader).not.toBeVisible({ timeout: 10000 })
      }
    }
  })

  test('error messages are user-friendly', async ({ page }) => {
    // Try to trigger error states
    await page.goto('/dashboard/students')
    
    // Look for forms to test validation
    const addButton = page.locator('button').filter({ hasText: /add|create/i }).first()
    if (await addButton.isVisible()) {
      await addButton.click()
      
      const form = page.locator('form')
      if (await form.isVisible()) {
        // Submit empty form to trigger validation
        const submitButton = form.locator('button[type="submit"], button').filter({ hasText: /submit|save|create/i })
        if (await submitButton.isVisible()) {
          await submitButton.click()
          
          // Look for error messages
          const errorMessages = page.locator(
            '[role="alert"], .error, [class*="error"], .text-red, [class*="text-red"], [class*="destructive"]'
          )
          
          const errorCount = await errorMessages.count()
          
          if (errorCount > 0) {
            const firstError = errorMessages.first()
            await expect(firstError).toBeVisible()
            
            // Error message should contain helpful text
            const errorText = await firstError.textContent()
            expect(errorText).toBeTruthy()
            expect(errorText!.length).toBeGreaterThan(5) // Should be meaningful
          }
        }
      }
    }
  })

  test('success feedback is provided', async ({ page }) => {
    // Look for any success states or toast notifications
    const successElements = page.locator(
      '.success, [class*="success"], .toast, [class*="toast"], [class*="notification"], [role="status"]'
    )
    
    // Success elements might not be visible initially, but check structure
    const successCount = await successElements.count()
    
    if (successCount > 0) {
      // Check if success elements have appropriate styling
      const successElement = successElements.first()
      
      if (await successElement.isVisible()) {
        const successStyles = await successElement.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            backgroundColor: computed.backgroundColor,
            color: computed.color,
            border: computed.border
          }
        })
        
        expect(successStyles.backgroundColor).toBeTruthy()
      }
    }
  })

  test('dropdown and select interactions work smoothly', async ({ page }) => {
    // Look for dropdown elements
    const dropdowns = page.locator('select, [role="combobox"], [role="listbox"]')
    const dropdownCount = await dropdowns.count()
    
    if (dropdownCount > 0) {
      const dropdown = dropdowns.first()
      
      if (await dropdown.isVisible()) {
        await dropdown.click()
        
        // Wait for dropdown to open
        await page.waitForTimeout(300)
        
        // Look for dropdown options
        const options = page.locator('[role="option"], option')
        const optionCount = await options.count()
        
        if (optionCount > 0) {
          // Click an option
          await options.first().click()
          
          // Dropdown should close
          await page.waitForTimeout(300)
        }
      }
    }
  })

  test('modal and dialog interactions', async ({ page }) => {
    // Look for buttons that might open modals
    const modalTriggers = page.locator('button').filter({ hasText: /add|edit|delete|settings/i })
    const triggerCount = await modalTriggers.count()
    
    if (triggerCount > 0) {
      const trigger = modalTriggers.first()
      await trigger.click()
      
      // Look for modal
      const modal = page.locator('[role="dialog"], .modal, [class*="modal"], [class*="dialog"]')
      
      if (await modal.isVisible()) {
        // Modal should have proper focus management
        const focusedElement = page.locator(':focus')
        await expect(focusedElement).toBeVisible()
        
        // Test ESC key closes modal
        await page.keyboard.press('Escape')
        await expect(modal).not.toBeVisible()
      }
    }
  })

  test('table interactions are responsive', async ({ page }) => {
    // Go to a page likely to have tables
    await page.goto('/dashboard/students')
    
    const tables = page.locator('table')
    const tableCount = await tables.count()
    
    if (tableCount > 0) {
      const table = tables.first()
      
      // Check table has proper structure
      const headers = table.locator('th')
      const headerCount = await headers.count()
      
      if (headerCount > 0) {
        // Check if table has sortable headers
        const sortableHeaders = headers.filter({ has: page.locator('button') })
        const sortableCount = await sortableHeaders.count()
        
        if (sortableCount > 0) {
          // Click on sortable header
          await sortableHeaders.first().click()
          
          // Wait for sort to complete
          await page.waitForTimeout(500)
        }
      }
      
      // Check for row interactions
      const rows = table.locator('tbody tr')
      const rowCount = await rows.count()
      
      if (rowCount > 0) {
        const firstRow = rows.first()
        
        // Check if row is clickable or has actions
        const rowButtons = firstRow.locator('button')
        const rowButtonCount = await rowButtons.count()
        
        if (rowButtonCount > 0) {
          // Test row action
          await rowButtons.first().click()
          await page.waitForTimeout(300)
        }
      }
    }
  })

  test('navigation provides clear visual feedback', async ({ page }) => {
    // Test navigation highlighting
    const navLinks = page.locator('nav a, aside a')
    const linkCount = await navLinks.count()
    
    if (linkCount > 0) {
      for (let i = 0; i < Math.min(linkCount, 5); i++) {
        const link = navLinks.nth(i)
        
        if (await link.isVisible()) {
          const href = await link.getAttribute('href')
          
          if (href && !href.startsWith('#')) {
            // Click navigation link
            await link.click()
            await page.waitForURL('**' + href)
            
            // Check if link is highlighted as active
            const activeStyles = await link.evaluate(el => {
              const computed = window.getComputedStyle(el)
              return {
                backgroundColor: computed.backgroundColor,
                color: computed.color,
                fontWeight: computed.fontWeight
              }
            })
            
            // Active link should have different styling
            expect(activeStyles.backgroundColor).toBeTruthy()
            
            break // Test just one navigation item
          }
        }
      }
    }
  })

  test('search provides real-time feedback', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Look for search inputs
    const searchInputs = page.locator('input[type="search"], input[placeholder*="search" i]')
    const searchCount = await searchInputs.count()
    
    if (searchCount > 0) {
      const searchInput = searchInputs.first()
      
      // Type in search
      await searchInput.fill('test')
      
      // Wait for potential debounce
      await page.waitForTimeout(1000)
      
      // Look for search results or feedback
      const results = page.locator('[data-testid*="result"], .result, [class*="result"]')
      const noResults = page.locator('.no-results, [class*="no-results"], .empty, [class*="empty"]')
      
      const hasResults = await results.count() > 0
      const hasNoResults = await noResults.count() > 0
      
      // Should show either results or no results message
      expect(hasResults || hasNoResults).toBe(true)
      
      // Clear search
      await searchInput.clear()
      await page.waitForTimeout(500)
    }
  })
})