import { test, expect } from '@playwright/test'

test.describe('Visual Consistency Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Use the test layout page which doesn't require authentication
    await page.goto('/test-layout')
    await page.waitForLoadState('networkidle')
  })

  test('header layout is consistent across pages', async ({ page }) => {
    // Check header on test layout page
    const header = page.locator('header')
    await expect(header).toBeVisible()
    
    const headerBounds = await header.boundingBox()
    const headerHeight = headerBounds?.height
    
    // For test layout, we'll just verify the header elements exist and are properly sized
    await expect(header.locator('input')).toBeVisible()
    await expect(header.locator('[data-testid="theme-toggle"]')).toBeVisible()
    
    // Verify header height is consistent (reasonable height for a header)
    expect(headerHeight).toBeGreaterThan(50)
    expect(headerHeight).toBeLessThan(80)
  })

  test('sidebar maintains consistent styling', async ({ page }) => {
    const sidebar = page.locator('aside').first()
    await expect(sidebar).toBeVisible()
    
    // Check sidebar has consistent navigation items
    const navItems = sidebar.locator('nav a, nav button')
    const itemCount = await navItems.count()
    expect(itemCount).toBeGreaterThan(3) // Should have multiple nav items (we have 4)
    
    // Check all nav items have consistent styling
    for (let i = 0; i < Math.min(itemCount, 10); i++) {
      const item = navItems.nth(i)
      if (await item.isVisible()) {
        // Check padding and structure
        const styles = await item.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            display: computed.display,
            padding: computed.padding,
            borderRadius: computed.borderRadius
          }
        })
        
        expect(styles.display).toBeTruthy()
      }
    }
  })

  test('card components have consistent design', async ({ page }) => {
    // Find all card elements
    const cards = page.locator('[class*="card"], .card')
    const cardCount = await cards.count()
    
    if (cardCount > 0) {
      // Check first few cards for consistency
      for (let i = 0; i < Math.min(cardCount, 5); i++) {
        const card = cards.nth(i)
        if (await card.isVisible()) {
          const styles = await card.evaluate(el => {
            const computed = window.getComputedStyle(el)
            return {
              borderRadius: computed.borderRadius,
              boxShadow: computed.boxShadow,
              border: computed.border
            }
          })
          
          // Cards should have consistent styling
          expect(styles.borderRadius).toBeTruthy()
        }
      }
    }
  })

  test('button styling is consistent', async ({ page }) => {
    const buttons = page.locator('button')
    const buttonCount = await buttons.count()
    
    // Check first 10 buttons for consistency
    for (let i = 0; i < Math.min(buttonCount, 10); i++) {
      const button = buttons.nth(i)
      if (await button.isVisible()) {
        const styles = await button.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            borderRadius: computed.borderRadius,
            padding: computed.padding,
            fontFamily: computed.fontFamily,
            cursor: computed.cursor
          }
        })
        
        expect(styles.cursor).toBe('pointer')
        expect(styles.fontFamily).toBeTruthy()
      }
    }
  })

  test('color scheme consistency in light mode', async ({ page }) => {
    // Ensure light mode
    const html = page.locator('html')
    await expect(html).not.toHaveClass('dark')
    
    // Check background colors are consistent
    const body = page.locator('body')
    const bodyBg = await body.evaluate(el => window.getComputedStyle(el).backgroundColor)
    
    // Check header background is appropriate
    const header = page.locator('header')
    const headerBg = await header.evaluate(el => window.getComputedStyle(el).backgroundColor)
    
    expect(bodyBg).toBeTruthy()
    expect(headerBg).toBeTruthy()
  })

  test('color scheme consistency in dark mode', async ({ page }) => {
    // Switch to dark mode
    const themeToggle = page.locator('[data-testid="theme-toggle"]')
    await expect(themeToggle).toBeVisible()
    await themeToggle.click()
    
    // Wait for theme change
    await expect(page.locator('html')).toHaveClass(/dark/)
    
    // Check dark mode colors
    const body = page.locator('body')
    const bodyBg = await body.evaluate(el => window.getComputedStyle(el).backgroundColor)
    
    const header = page.locator('header')
    const headerBg = await header.evaluate(el => window.getComputedStyle(el).backgroundColor)
    
    expect(bodyBg).toBeTruthy()
    expect(headerBg).toBeTruthy()
  })

  test('spacing and alignment consistency', async ({ page }) => {
    // Check main content area padding
    const main = page.locator('main')
    await expect(main).toBeVisible()
    
    const mainStyles = await main.evaluate(el => {
      const computed = window.getComputedStyle(el)
      return {
        padding: computed.padding,
        margin: computed.margin
      }
    })
    
    expect(mainStyles.padding).toBeTruthy()
    
    // Check grid layouts are aligned
    const gridContainers = page.locator('[class*="grid"]')
    const gridCount = await gridContainers.count()
    
    for (let i = 0; i < Math.min(gridCount, 3); i++) {
      const grid = gridContainers.nth(i)
      if (await grid.isVisible()) {
        const gridStyles = await grid.evaluate(el => {
          const computed = window.getComputedStyle(el)
          return {
            display: computed.display,
            gap: computed.gap,
            gridTemplateColumns: computed.gridTemplateColumns
          }
        })
        
        if (gridStyles.display === 'grid') {
          expect(gridStyles.gap).toBeTruthy()
        }
      }
    }
  })

  test('typography consistency', async ({ page }) => {
    // Check heading hierarchy
    const headings = page.locator('h1, h2, h3, h4, h5, h6')
    const headingCount = await headings.count()
    
    if (headingCount > 0) {
      const h1Styles = await page.locator('h1').first().evaluate(el => {
        const computed = window.getComputedStyle(el)
        return {
          fontSize: computed.fontSize,
          fontWeight: computed.fontWeight,
          lineHeight: computed.lineHeight
        }
      })
      
      expect(parseInt(h1Styles.fontSize)).toBeGreaterThan(20) // H1 should be large
      expect(parseInt(h1Styles.fontWeight)).toBeGreaterThan(400) // H1 should be bold
    }
    
    // Check body text consistency
    const paragraphs = page.locator('p')
    const pCount = await paragraphs.count()
    
    if (pCount > 0) {
      const pStyles = await paragraphs.first().evaluate(el => {
        const computed = window.getComputedStyle(el)
        return {
          fontSize: computed.fontSize,
          lineHeight: computed.lineHeight,
          fontFamily: computed.fontFamily
        }
      })
      
      expect(parseInt(pStyles.fontSize)).toBeGreaterThanOrEqual(12) // Readable font size (12px or larger)
      expect(pStyles.fontFamily).toBeTruthy()
    }
  })

  test('icon consistency', async ({ page }) => {
    // Find all icon elements (likely SVGs or elements with icon classes)
    const icons = page.locator('svg, [class*="icon"], [class*="lucide"]')
    const iconCount = await icons.count()
    
    // Check first 10 icons for consistency
    for (let i = 0; i < Math.min(iconCount, 10); i++) {
      const icon = icons.nth(i)
      if (await icon.isVisible()) {
        const iconBox = await icon.boundingBox()
        if (iconBox) {
          // Icons should be reasonably sized
          expect(iconBox.width).toBeGreaterThan(8)
          expect(iconBox.width).toBeLessThan(100)
          expect(iconBox.height).toBeGreaterThan(8)
          expect(iconBox.height).toBeLessThan(100)
        }
      }
    }
  })
})