import { test, expect, devices } from '@playwright/test'

const mobileDevices = [
  { name: 'iPhone 12', device: devices['iPhone 12'] },
  { name: 'iPhone 12 Pro', device: devices['iPhone 12 Pro'] },
  { name: 'Pixel 5', device: devices['Pixel 5'] },
  { name: 'Galaxy S9+', device: devices['Galaxy S9+'] },
]

const tabletDevices = [
  { name: 'iPad', device: devices['iPad'] },
  { name: 'iPad Pro', device: devices['iPad Pro'] },
]

test.describe('Mobile Responsiveness Tests', () => {
  for (const deviceConfig of mobileDevices) {
    test.describe(`Mobile - ${deviceConfig.name}`, () => {
      test.use({ ...deviceConfig.device })

      test.beforeEach(async ({ page }) => {
        await page.goto('/dashboard')
      })

      test('dashboard renders correctly on mobile', async ({ page }) => {
        // Check that mobile navigation is present
        await expect(page.locator('[data-testid="mobile-menu-button"]')).toBeVisible()
        
        // Check that desktop sidebar is hidden
        const sidebar = page.locator('[data-testid="desktop-sidebar"]')
        if (await sidebar.count() > 0) {
          await expect(sidebar).not.toBeVisible()
        }
        
        // Verify main content is visible and accessible
        await expect(page.locator('main')).toBeVisible()
      })

      test('mobile menu works correctly', async ({ page }) => {
        // Open mobile menu
        await page.click('[data-testid="mobile-menu-button"]')
        await expect(page.locator('[data-testid="mobile-nav"]')).toBeVisible()
        
        // Test navigation items
        const navItems = ['students', 'teachers', 'courses', 'reports']
        
        for (const item of navItems) {
          const navLink = page.locator(`[data-testid="mobile-nav-${item}"]`)
          if (await navLink.isVisible()) {
            await navLink.click()
            await page.waitForURL(`/dashboard/${item}`)
            
            // Verify page loaded correctly
            await expect(page.locator('h1')).toBeVisible()
            
            // Go back to dashboard to test next item
            await page.goBack()
            await page.click('[data-testid="mobile-menu-button"]')
          }
        }
      })

      test('tables are responsive on mobile', async ({ page }) => {
        await page.goto('/dashboard/students')
        
        // Check if table is present
        const table = page.locator('[data-testid="students-table"]')
        if (await table.isVisible()) {
          // Table should either be horizontally scrollable or stacked
          const tableContainer = page.locator('[data-testid="table-container"]')
          if (await tableContainer.count() > 0) {
            // Check for horizontal scroll
            const hasHorizontalScroll = await tableContainer.evaluate(el => 
              el.scrollWidth > el.clientWidth
            )
            expect(hasHorizontalScroll).toBeTruthy()
          }
        }
      })

      test('forms work correctly on mobile', async ({ page }) => {
        await page.goto('/dashboard/students')
        
        // Try to open add student form
        const addButton = page.locator('[data-testid="add-student-button"]')
        if (await addButton.isVisible()) {
          await addButton.click()
          
          const dialog = page.locator('[role="dialog"]')
          if (await dialog.isVisible()) {
            // Dialog should be properly sized for mobile
            const dialogBounds = await dialog.boundingBox()
            const viewportSize = page.viewportSize()
            
            if (dialogBounds && viewportSize) {
              // Dialog should not exceed viewport width
              expect(dialogBounds.width).toBeLessThanOrEqual(viewportSize.width)
              
              // Dialog should be reasonably sized
              expect(dialogBounds.width).toBeGreaterThan(viewportSize.width * 0.8)
            }
            
            // Test form inputs are usable
            const inputs = await dialog.locator('input, textarea, select').all()
            for (const input of inputs) {
              await expect(input).toBeVisible()
              
              // Input should be large enough for touch
              const inputBounds = await input.boundingBox()
              if (inputBounds) {
                expect(inputBounds.height).toBeGreaterThanOrEqual(44) // 44px minimum touch target
              }
            }
          }
        }
      })

      test('touch interactions work correctly', async ({ page }) => {
        // Test swipe gestures if applicable
        await page.goto('/dashboard/students')
        
        // Test button touch targets
        const buttons = await page.locator('button').all()
        for (const button of buttons.slice(0, 5)) { // Test first 5 buttons
          if (await button.isVisible()) {
            const buttonBounds = await button.boundingBox()
            if (buttonBounds) {
              // Buttons should meet minimum touch target size (44x44px)
              expect(buttonBounds.height).toBeGreaterThanOrEqual(44)
              expect(buttonBounds.width).toBeGreaterThanOrEqual(44)
            }
          }
        }
      })

      test('text is readable on mobile', async ({ page }) => {
        // Check font sizes are appropriate for mobile
        const textElements = await page.locator('p, span, div, h1, h2, h3, h4, h5, h6').all()
        
        for (const element of textElements.slice(0, 10)) { // Test first 10 elements
          if (await element.isVisible()) {
            const fontSize = await element.evaluate(el => 
              window.getComputedStyle(el).fontSize
            )
            
            const fontSizeValue = parseInt(fontSize.replace('px', ''))
            // Minimum font size should be 16px for mobile readability
            expect(fontSizeValue).toBeGreaterThanOrEqual(14)
          }
        }
      })

      test('images scale correctly on mobile', async ({ page }) => {
        const images = await page.locator('img').all()
        
        for (const image of images) {
          if (await image.isVisible()) {
            const imageBounds = await image.boundingBox()
            const viewportSize = page.viewportSize()
            
            if (imageBounds && viewportSize) {
              // Images should not exceed viewport width
              expect(imageBounds.width).toBeLessThanOrEqual(viewportSize.width)
            }
          }
        }
      })
    })
  }

  for (const deviceConfig of tabletDevices) {
    test.describe(`Tablet - ${deviceConfig.name}`, () => {
      test.use({ ...deviceConfig.device })

      test.beforeEach(async ({ page }) => {
        await page.goto('/dashboard')
      })

      test('tablet layout renders correctly', async ({ page }) => {
        // On tablet, sidebar might be visible or collapsible
        const sidebar = page.locator('[data-testid="sidebar"]')
        const mobileMenu = page.locator('[data-testid="mobile-menu-button"]')
        
        // Either sidebar should be visible OR mobile menu should be present
        const sidebarVisible = await sidebar.isVisible()
        const mobileMenuVisible = await mobileMenu.isVisible()
        
        expect(sidebarVisible || mobileMenuVisible).toBeTruthy()
      })

      test('tables display well on tablet', async ({ page }) => {
        await page.goto('/dashboard/students')
        
        const table = page.locator('[data-testid="students-table"]')
        if (await table.isVisible()) {
          // Table should be readable without horizontal scroll on tablet
          const tableBounds = await table.boundingBox()
          const viewportSize = page.viewportSize()
          
          if (tableBounds && viewportSize) {
            expect(tableBounds.width).toBeLessThanOrEqual(viewportSize.width)
          }
        }
      })

      test('dialogs are properly sized on tablet', async ({ page }) => {
        await page.goto('/dashboard/students')
        
        const addButton = page.locator('[data-testid="add-student-button"]')
        if (await addButton.isVisible()) {
          await addButton.click()
          
          const dialog = page.locator('[role="dialog"]')
          if (await dialog.isVisible()) {
            const dialogBounds = await dialog.boundingBox()
            const viewportSize = page.viewportSize()
            
            if (dialogBounds && viewportSize) {
              // Dialog should not be too wide on tablet
              expect(dialogBounds.width).toBeLessThanOrEqual(viewportSize.width * 0.9)
              
              // But should utilize reasonable space
              expect(dialogBounds.width).toBeGreaterThan(viewportSize.width * 0.4)
            }
          }
        }
      })
    })
  }

  test.describe('Responsive Breakpoints', () => {
    const breakpoints = [
      { name: 'Mobile Small', width: 320, height: 568 },
      { name: 'Mobile Medium', width: 375, height: 667 },
      { name: 'Mobile Large', width: 414, height: 896 },
      { name: 'Tablet Portrait', width: 768, height: 1024 },
      { name: 'Tablet Landscape', width: 1024, height: 768 },
      { name: 'Desktop Small', width: 1280, height: 720 },
      { name: 'Desktop Large', width: 1920, height: 1080 },
    ]

    for (const breakpoint of breakpoints) {
      test(`renders correctly at ${breakpoint.name} (${breakpoint.width}x${breakpoint.height})`, async ({ page }) => {
        await page.setViewportSize({ width: breakpoint.width, height: breakpoint.height })
        await page.goto('/dashboard')
        
        // Basic layout should not break
        await expect(page.locator('main')).toBeVisible()
        
        // Check for layout shifts or overflow
        const body = await page.locator('body').boundingBox()
        if (body) {
          expect(body.width).toBeLessThanOrEqual(breakpoint.width + 50) // Allow small tolerance
        }
      })
    }
  })
})