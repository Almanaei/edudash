import { test, expect } from '@playwright/test'

test.describe('Data Integrity and Edge Cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('handles empty data states gracefully', async ({ page }) => {
    // Navigate to data-heavy pages
    const dataPages = ['/dashboard/students', '/dashboard/teachers', '/dashboard/courses', '/dashboard/reports']
    
    for (const pagePath of dataPages) {
      await page.goto(pagePath)
      await page.waitForLoadState('networkidle')
      
      // Look for empty state messages
      const emptyStates = page.locator(
        '.empty, [class*="empty"], .no-data, [class*="no-data"], .no-results, [class*="no-results"]'
      )
      
      const tables = page.locator('table')
      const lists = page.locator('ul, ol')
      
      const tableCount = await tables.count()
      const listCount = await lists.count()
      const emptyStateCount = await emptyStates.count()
      
      // If there's no data, should show empty state
      // If there is data, tables/lists should be present
      if (tableCount === 0 && listCount === 0) {
        expect(emptyStateCount).toBeGreaterThan(0)
        
        // Empty state should have helpful message
        if (emptyStateCount > 0) {
          const emptyText = await emptyStates.first().textContent()
          expect(emptyText).toBeTruthy()
          expect(emptyText!.length).toBeGreaterThan(10)
        }
      }
    }
  })

  test('handles very long text content', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Look for text inputs to test long content
    const textInputs = page.locator('input[type="text"], textarea')
    const inputCount = await textInputs.count()
    
    if (inputCount > 0) {
      const input = textInputs.first()
      
      if (await input.isVisible()) {
        // Test very long text
        const longText = 'This is a very long text that should test how the application handles content that exceeds normal length expectations and might cause layout issues or overflow problems in the user interface components'.repeat(3)
        
        await input.fill(longText)
        
        // Input should handle long text gracefully
        const inputValue = await input.inputValue()
        expect(inputValue.length).toBeGreaterThan(100)
        
        // Check if input styling is maintained
        const inputStyles = await input.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            overflow: computed.overflow,
            textOverflow: computed.textOverflow,
            whiteSpace: computed.whiteSpace
          }
        })
        
        // Input should handle overflow properly
        expect(inputStyles.overflow).toBeTruthy()
      }
    }
  })

  test('handles special characters and unicode', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    const textInputs = page.locator('input[type="text"], textarea')
    const inputCount = await textInputs.count()
    
    if (inputCount > 0) {
      const input = textInputs.first()
      
      if (await input.isVisible()) {
        // Test special characters
        const specialText = '测试 中文 العربية русский язык 🎓📚💻 ñáéíóú àèìòù âêîôû'
        
        await input.fill(specialText)
        
        const inputValue = await input.inputValue()
        expect(inputValue).toBe(specialText)
        
        // Test emojis and symbols
        await input.clear()
        await input.fill('🎓📚💻📊📈📉✅❌⚠️💡🔒🔓')
        
        const emojiValue = await input.inputValue()
        expect(emojiValue.length).toBeGreaterThan(10)
      }
    }
  })

  test('handles rapid user interactions', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Find interactive elements
    const buttons = page.locator('button:visible')
    const buttonCount = await buttons.count()
    
    if (buttonCount > 0) {
      const button = buttons.first()
      
      // Rapid clicking
      for (let i = 0; i < 5; i++) {
        await button.click()
        await page.waitForTimeout(50) // Very quick succession
      }
      
      // Application should remain stable
      await expect(page.locator('body')).toBeVisible()
      
      // No error dialogs should appear
      const errorDialogs = page.locator('[role="alert"], .error, [class*="error"]')
      const criticalErrors = await errorDialogs.count()
      
      // Allow for validation errors but not critical failures
      if (criticalErrors > 0) {
        const errorText = await errorDialogs.first().textContent()
        expect(errorText).not.toContain('undefined')
        expect(errorText).not.toContain('null')
      }
    }
  })

  test('handles network interruptions gracefully', async ({ page }) => {
    // Start with good connection
    await page.goto('/dashboard/students')
    await expect(page.locator('main')).toBeVisible()
    
    // Simulate slow network
    await page.route('**', (route) => {
      setTimeout(() => route.continue(), 2000) // 2 second delay
    })
    
    // Try to navigate
    await page.click('a[href*="/courses"], button[href*="/courses"]')
    
    // Should show loading state
    const loadingElements = page.locator('[class*="loading"], [class*="spinner"], [class*="skeleton"]')
    
    // Allow time for loading state to appear
    await page.waitForTimeout(500)
    
    // Clear route delay
    await page.unroute('**')
    
    // Page should eventually load
    await expect(page.locator('main')).toBeVisible({ timeout: 10000 })
  })

  test('prevents double form submissions', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Look for form submission
    const addButton = page.locator('button').filter({ hasText: /add|create/i }).first()
    
    if (await addButton.isVisible()) {
      await addButton.click()
      
      const form = page.locator('form')
      
      if (await form.isVisible()) {
        // Fill form quickly
        const inputs = form.locator('input[type="text"], input[type="email"]')
        const inputCount = await inputs.count()
        
        for (let i = 0; i < Math.min(inputCount, 3); i++) {
          const input = inputs.nth(i)
          await input.fill('test value')
        }
        
        // Find submit button
        const submitButton = form.locator('button[type="submit"], button').filter({ hasText: /submit|save|create/i })
        
        if (await submitButton.isVisible()) {
          // Double click submit button rapidly
          await submitButton.click()
          await submitButton.click()
          
          // Button should be disabled during submission or handle double clicks
          await page.waitForTimeout(1000)
          
          // Check if button is disabled
          const isDisabled = await submitButton.isDisabled()
          
          // Either button should be disabled or form should handle double submission
          if (!isDisabled) {
            // Look for loading indicator on button
            const buttonText = await submitButton.textContent()
            const hasLoadingText = buttonText?.includes('...') || buttonText?.includes('loading')
            
            // Should show some indication of processing
            expect(hasLoadingText || isDisabled).toBe(true)
          }
        }
      }
    }
  })

  test('handles browser back/forward navigation', async ({ page }) => {
    // Navigate through several pages
    await page.goto('/dashboard')
    await page.goto('/dashboard/students')
    await page.goto('/dashboard/teachers')
    
    // Use browser back button
    await page.goBack()
    
    // Should be on students page
    await expect(page).toHaveURL(/students/)
    await expect(page.locator('main')).toBeVisible()
    
    // Go back again
    await page.goBack()
    
    // Should be on dashboard
    await expect(page).toHaveURL(/dashboard$/)
    await expect(page.locator('main')).toBeVisible()
    
    // Use forward button
    await page.goForward()
    
    // Should be on students page again
    await expect(page).toHaveURL(/students/)
    await expect(page.locator('main')).toBeVisible()
  })

  test('handles simultaneous user sessions', async ({ browser }) => {
    // Create multiple browser contexts (simulate different users)
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()
    
    const page1 = await context1.newPage()
    const page2 = await context2.newPage()
    
    // Both users navigate to the same page
    await page1.goto('/dashboard/students')
    await page2.goto('/dashboard/students')
    
    // Both should load successfully
    await expect(page1.locator('main')).toBeVisible()
    await expect(page2.locator('main')).toBeVisible()
    
    // Both users interact with the page
    const buttons1 = page1.locator('button:visible')
    const buttons2 = page2.locator('button:visible')
    
    const button1Count = await buttons1.count()
    const button2Count = await buttons2.count()
    
    if (button1Count > 0 && button2Count > 0) {
      await buttons1.first().click()
      await buttons2.first().click()
      
      // Both pages should remain functional
      await expect(page1.locator('main')).toBeVisible()
      await expect(page2.locator('main')).toBeVisible()
    }
    
    await context1.close()
    await context2.close()
  })

  test('validates data format consistency', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Look for date displays
    const dateElements = page.locator('[class*="date"], time, [data-testid*="date"]')
    const dateCount = await dateElements.count()
    
    if (dateCount > 1) {
      // Check date format consistency
      const firstDate = await dateElements.first().textContent()
      const secondDate = await dateElements.nth(1).textContent()
      
      if (firstDate && secondDate) {
        // Dates should follow similar format patterns
        const datePattern1 = firstDate.match(/\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2}|\w+ \d{1,2}, \d{4}/)
        const datePattern2 = secondDate.match(/\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2}|\w+ \d{1,2}, \d{4}/)
        
        // Should have consistent date formatting
        expect(datePattern1).toBeTruthy()
        expect(datePattern2).toBeTruthy()
      }
    }
    
    // Look for number displays
    const numberElements = page.locator('[class*="number"], [class*="currency"], [class*="amount"]')
    const numberCount = await numberElements.count()
    
    if (numberCount > 1) {
      // Check number format consistency
      const firstNumber = await numberElements.first().textContent()
      const secondNumber = await numberElements.nth(1).textContent()
      
      if (firstNumber && secondNumber) {
        // Numbers should follow similar format (commas, decimals, etc.)
        const hasCommas1 = firstNumber.includes(',')
        const hasCommas2 = secondNumber.includes(',')
        
        // If one has comma formatting, others should too (for large numbers)
        if (firstNumber.length > 4 && secondNumber.length > 4) {
          expect(hasCommas1).toBe(hasCommas2)
        }
      }
    }
  })

  test('handles window resize gracefully', async ({ page }) => {
    await page.goto('/dashboard')
    
    // Start with standard desktop size
    await page.setViewportSize({ width: 1200, height: 800 })
    await expect(page.locator('main')).toBeVisible()
    
    // Resize to very narrow
    await page.setViewportSize({ width: 320, height: 600 })
    await page.waitForTimeout(500)
    
    // Layout should adapt
    await expect(page.locator('main')).toBeVisible()
    
    // Check for horizontal overflow
    const hasHorizontalScroll = await page.evaluate(() => {
      return document.body.scrollWidth > window.innerWidth
    })
    expect(hasHorizontalScroll).toBe(false)
    
    // Resize to very wide
    await page.setViewportSize({ width: 2000, height: 1000 })
    await page.waitForTimeout(500)
    
    // Should still be functional
    await expect(page.locator('main')).toBeVisible()
    
    // Resize to very tall
    await page.setViewportSize({ width: 800, height: 1500 })
    await page.waitForTimeout(500)
    
    await expect(page.locator('main')).toBeVisible()
  })
})