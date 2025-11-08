import { test, expect } from '@playwright/test'

test.describe('Performance and UX Quality Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('page loads within acceptable time', async ({ page }) => {
    const startTime = Date.now()
    
    await page.goto('/dashboard/students')
    
    // Wait for main content to be visible
    await expect(page.locator('main, [role="main"]')).toBeVisible()
    
    const loadTime = Date.now() - startTime
    
    // Page should load within 5 seconds
    expect(loadTime).toBeLessThan(5000)
  })

  test('images load properly and have alt text', async ({ page }) => {
    const images = page.locator('img')
    const imageCount = await images.count()
    
    for (let i = 0; i < Math.min(imageCount, 10); i++) {
      const img = images.nth(i)
      
      if (await img.isVisible()) {
        // Check if image has alt text
        const altText = await img.getAttribute('alt')
        expect(altText).toBeTruthy()
        
        // Check if image loaded successfully
        const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth)
        expect(naturalWidth).toBeGreaterThan(0)
      }
    }
  })

  test('no layout shift during content loading', async ({ page }) => {
    // Start navigation to a content-heavy page
    const navigationPromise = page.goto('/dashboard/reports')
    
    // Capture initial layout
    const initialLayout = await page.locator('body').boundingBox()
    
    await navigationPromise
    await page.waitForLoadState('networkidle')
    
    // Capture final layout
    const finalLayout = await page.locator('body').boundingBox()
    
    // Body dimensions should be stable
    if (initialLayout && finalLayout) {
      const widthDiff = Math.abs(finalLayout.width - initialLayout.width)
      expect(widthDiff).toBeLessThan(10) // Allow small differences
    }
  })

  test('no horizontal scroll on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    
    const pages = ['/dashboard', '/dashboard/students', '/dashboard/teachers', '/dashboard/courses']
    
    for (const pagePath of pages) {
      await page.goto(pagePath)
      await page.waitForLoadState('networkidle')
      
      // Check if there's horizontal overflow
      const hasHorizontalScroll = await page.evaluate(() => {
        return document.body.scrollWidth > window.innerWidth
      })
      
      expect(hasHorizontalScroll).toBe(false)
    }
  })

  test('touch targets are appropriately sized', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Check button sizes
    const buttons = page.locator('button:visible')
    const buttonCount = await buttons.count()
    
    for (let i = 0; i < Math.min(buttonCount, 10); i++) {
      const button = buttons.nth(i)
      const buttonBox = await button.boundingBox()
      
      if (buttonBox) {
        // Minimum touch target size should be 44x44px
        expect(buttonBox.height).toBeGreaterThanOrEqual(40) // Allow slight tolerance
        expect(buttonBox.width).toBeGreaterThanOrEqual(40)
      }
    }
    
    // Check link sizes
    const links = page.locator('a:visible')
    const linkCount = await links.count()
    
    for (let i = 0; i < Math.min(linkCount, 10); i++) {
      const link = links.nth(i)
      const linkBox = await link.boundingBox()
      
      if (linkBox) {
        // Links should also be appropriately sized for touch
        expect(linkBox.height).toBeGreaterThanOrEqual(32)
      }
    }
  })

  test('content is readable without zooming', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Check font sizes
    const textElements = page.locator('p, span, div, h1, h2, h3, h4, h5, h6, label, button')
    const elementCount = await textElements.count()
    
    for (let i = 0; i < Math.min(elementCount, 20); i++) {
      const element = textElements.nth(i)
      
      if (await element.isVisible()) {
        const fontSize = await element.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return parseInt(computed.fontSize)
        })
        
        // Minimum font size should be 14px for mobile readability
        expect(fontSize).toBeGreaterThanOrEqual(14)
      }
    }
  })

  test('animations are smooth and purposeful', async ({ page }) => {
    // Look for elements that might have animations/transitions
    const animatedElements = page.locator('[class*="animate"], [class*="transition"], button, a')
    const elementCount = await animatedElements.count()
    
    if (elementCount > 0) {
      const element = animatedElements.first()
      
      if (await element.isVisible()) {
        // Check for CSS transitions/animations
        const styles = await element.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            transition: computed.transition,
            animation: computed.animation,
            transitionDuration: computed.transitionDuration
          }
        })
        
        // If transitions exist, they shouldn't be too long
        if (styles.transitionDuration && styles.transitionDuration !== '0s') {
          const duration = parseFloat(styles.transitionDuration)
          expect(duration).toBeLessThan(1) // Less than 1 second
        }
      }
    }
  })

  test('form validation is immediate and helpful', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Find form inputs
    const emailInputs = page.locator('input[type="email"], input[name*="email"], input[placeholder*="email" i]')
    const emailCount = await emailInputs.count()
    
    if (emailCount > 0) {
      const emailInput = emailInputs.first()
      
      if (await emailInput.isVisible()) {
        // Enter invalid email
        await emailInput.fill('invalid-email')
        await emailInput.blur()
        
        // Look for validation message
        const validationMessage = page.locator('[role="alert"], .error, [class*="error"]')
        
        // Should show validation error quickly
        await expect(validationMessage).toBeVisible({ timeout: 2000 })
        
        // Error message should be descriptive
        const errorText = await validationMessage.textContent()
        expect(errorText).toContain('email') // Should mention email format
      }
    }
  })

  test('keyboard navigation follows logical order', async ({ page }) => {
    // Start keyboard navigation
    await page.keyboard.press('Tab')
    
    const focusOrder = []
    
    // Tab through first 15 elements to check order
    for (let i = 0; i < 15; i++) {
      const focusedElement = page.locator(':focus')
      
      if (await focusedElement.isVisible()) {
        const elementInfo = await focusedElement.evaluate(el => ({
          tagName: el.tagName,
          type: el.getAttribute('type'),
          id: el.id,
          className: el.className,
          rect: el.getBoundingClientRect()
        }))
        
        focusOrder.push(elementInfo)
      }
      
      await page.keyboard.press('Tab')
    }
    
    // Focus order should generally move from top to bottom, left to right
    expect(focusOrder.length).toBeGreaterThan(5)
    
    // Check first few elements follow logical order
    for (let i = 1; i < Math.min(focusOrder.length, 5); i++) {
      const prev = focusOrder[i - 1]
      const curr = focusOrder[i]
      
      // Current element should be below or to the right of previous
      const topIncreased = curr.rect.top >= prev.rect.top - 10 // Allow some tolerance
      const leftLogical = curr.rect.top > prev.rect.top + 20 || curr.rect.left >= prev.rect.left - 10
      
      expect(topIncreased || leftLogical).toBe(true)
    }
  })

  test('error boundaries handle failures gracefully', async ({ page }) => {
    // Monitor console errors
    const consoleErrors: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    
    // Monitor unhandled exceptions
    const pageErrors: string[] = []
    page.on('pageerror', err => {
      pageErrors.push(err.message)
    })
    
    // Navigate through different pages
    const pages = ['/dashboard', '/dashboard/students', '/dashboard/teachers', '/dashboard/courses']
    
    for (const pagePath of pages) {
      await page.goto(pagePath)
      await page.waitForLoadState('networkidle')
    }
    
    // Should not have critical JavaScript errors
    const criticalErrors = [...consoleErrors, ...pageErrors].filter(error => 
      error.includes('TypeError') || 
      error.includes('ReferenceError') ||
      error.includes('is not a function')
    )
    
    expect(criticalErrors.length).toBe(0)
  })

  test('tables handle large datasets gracefully', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    const tables = page.locator('table')
    const tableCount = await tables.count()
    
    if (tableCount > 0) {
      const table = tables.first()
      
      // Check if table has many rows
      const rows = table.locator('tbody tr')
      const rowCount = await rows.count()
      
      if (rowCount > 10) {
        // Table should be performant with scrolling
        await page.mouse.wheel(0, 500)
        await page.waitForTimeout(100)
        
        // Should still be responsive
        await expect(table).toBeVisible()
        
        // Check for virtual scrolling or pagination
        const pagination = page.locator('[class*="pagination"], .pager')
        const virtualScroll = page.locator('[class*="virtual"], [class*="scroll"]')
        
        const hasPagination = await pagination.count() > 0
        const hasVirtualScroll = await virtualScroll.count() > 0
        
        // Large datasets should use pagination or virtual scrolling
        if (rowCount > 50) {
          expect(hasPagination || hasVirtualScroll).toBe(true)
        }
      }
    }
  })

  test('offline experience degrades gracefully', async ({ page }) => {
    // Start online
    await page.goto('/dashboard')
    await expect(page.locator('main')).toBeVisible()
    
    // Go offline
    await page.context().setOffline(true)
    
    // Try to navigate
    await page.goto('/dashboard/students')
    
    // Should show some kind of offline message or cached content
    const offlineIndicators = page.locator(
      '[class*="offline"], .offline, [class*="network"], .network-error, [role="alert"]'
    )
    
    // Either show offline message or cached content should still work
    const hasOfflineIndicator = await offlineIndicators.count() > 0
    const hasContent = await page.locator('main').isVisible()
    
    expect(hasOfflineIndicator || hasContent).toBe(true)
    
    // Go back online
    await page.context().setOffline(false)
  })

  test('focus management in single page navigation', async ({ page }) => {
    // Start with focus on an element
    await page.keyboard.press('Tab')
    const initialFocus = page.locator(':focus')
    await expect(initialFocus).toBeVisible()
    
    // Navigate using client-side routing
    const navLink = page.locator('nav a, aside a').first()
    if (await navLink.isVisible()) {
      await navLink.click()
      await page.waitForTimeout(500)
      
      // Focus should be managed appropriately after navigation
      const newFocus = page.locator(':focus')
      
      // Either focus should be on main content or preserved appropriately
      const focusedElement = await newFocus.evaluate(el => el?.tagName)
      expect(focusedElement).toBeTruthy()
    }
  })
})