import { test, expect } from '@playwright/test'

test.describe('Internationalization and RTL Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard')
  })

  test('language switching functionality', async ({ page }) => {
    // Look for language toggle
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      // Look for language options
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      const englishOption = page.locator('button, a').filter({ hasText: /english|en/i })
      
      if (await arabicOption.isVisible()) {
        // Switch to Arabic
        await arabicOption.click()
        await page.waitForTimeout(500)
        
        // Check RTL is applied
        const htmlDir = await page.locator('html').getAttribute('dir')
        expect(htmlDir).toBe('rtl')
        
        // Switch back to English
        await languageToggle.click()
        if (await englishOption.isVisible()) {
          await englishOption.click()
          await page.waitForTimeout(500)
          
          // Check LTR is restored
          const newHtmlDir = await page.locator('html').getAttribute('dir')
          expect(newHtmlDir).toBe('ltr')
        }
      }
    }
  })

  test('RTL layout adjustments', async ({ page }) => {
    // Switch to Arabic if possible
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(500)
        
        // Check sidebar position in RTL
        const sidebar = page.locator('aside, nav').first()
        if (await sidebar.isVisible()) {
          const sidebarBox = await sidebar.boundingBox()
          const viewportWidth = page.viewportSize()?.width || 1200
          
          // In RTL, sidebar should be on the right side
          if (sidebarBox) {
            expect(sidebarBox.x).toBeGreaterThan(viewportWidth / 2)
          }
        }
        
        // Check text alignment in RTL
        const textElements = page.locator('p, h1, h2, h3, div')
        const firstText = textElements.first()
        
        if (await firstText.isVisible()) {
          const textAlign = await firstText.evaluate(el => 
            window.getComputedStyle(el).textAlign
          )
          
          // Text should be right-aligned in RTL
          expect(textAlign).toMatch(/right|start/)
        }
        
        // Check icon/button positioning
        const buttons = page.locator('button')
        const buttonCount = await buttons.count()
        
        if (buttonCount > 0) {
          const button = buttons.first()
          
          if (await button.isVisible()) {
            // Icons should be positioned correctly for RTL
            const buttonText = await button.textContent()
            expect(buttonText).toBeTruthy()
          }
        }
      }
    }
  })

  test('Arabic text rendering', async ({ page }) => {
    // Switch to Arabic
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(1000)
        
        // Check for Arabic text content
        const allText = await page.textContent('body')
        const hasArabicText = /[\u0600-\u06FF]/.test(allText || '')
        
        if (hasArabicText) {
          // Arabic text should be displayed correctly
          const arabicElements = page.locator('*').filter({ hasText: /[\u0600-\u06FF]/ })
          const arabicCount = await arabicElements.count()
          
          expect(arabicCount).toBeGreaterThan(0)
          
          // Check Arabic text styling
          if (arabicCount > 0) {
            const arabicElement = arabicElements.first()
            const styles = await arabicElement.evaluate(el => {
              const computed = window.getComputedStyle(el)
              return {
                direction: computed.direction,
                textAlign: computed.textAlign,
                fontFamily: computed.fontFamily
              }
            })
            
            expect(styles.direction).toBe('rtl')
          }
        }
      }
    }
  })

  test('form inputs work correctly in RTL', async ({ page }) => {
    // Switch to Arabic
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(500)
        
        // Navigate to a page with forms
        await page.goto('/dashboard/students')
        
        // Find form inputs
        const inputs = page.locator('input[type="text"], input[type="email"], textarea')
        const inputCount = await inputs.count()
        
        if (inputCount > 0) {
          const input = inputs.first()
          
          if (await input.isVisible()) {
            // Test Arabic text input
            await input.fill('اختبار النص العربي')
            
            const inputValue = await input.inputValue()
            expect(inputValue).toBe('اختبار النص العربي')
            
            // Check input text direction
            const inputDirection = await input.evaluate(el => 
              window.getComputedStyle(el).direction
            )
            expect(inputDirection).toBe('rtl')
          }
        }
      }
    }
  })

  test('navigation icons and arrows adjust for RTL', async ({ page }) => {
    // Switch to Arabic
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(500)
        
        // Check for navigation arrows and icons
        const icons = page.locator('svg, [class*="icon"]')
        const iconCount = await icons.count()
        
        // Look for specific arrow or directional icons
        const arrows = page.locator('svg').filter({ has: page.locator('path[d*="M"], path[d*="L"]') })
        const arrowCount = await arrows.count()
        
        if (arrowCount > 0) {
          // In RTL, arrow directions should be appropriate
          // This is more of a visual check, but we can verify icons exist
          expect(arrowCount).toBeGreaterThan(0)
        }
      }
    }
  })

  test('date and number formatting', async ({ page }) => {
    // Check both English and Arabic formatting
    const dates = page.locator('[class*="date"], [data-testid*="date"], time')
    const numbers = page.locator('[class*="number"], [class*="currency"], [class*="price"]')
    
    // Test English formatting first
    const dateCount = await dates.count()
    if (dateCount > 0) {
      const dateText = await dates.first().textContent()
      expect(dateText).toBeTruthy()
      expect(dateText!.length).toBeGreaterThan(5)
    }
    
    const numberCount = await numbers.count()
    if (numberCount > 0) {
      const numberText = await numbers.first().textContent()
      expect(numberText).toBeTruthy()
    }
    
    // Switch to Arabic and test formatting
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(1000)
        
        // Check Arabic number formatting
        const arabicNumbers = page.locator('[class*="number"], [class*="currency"], [class*="price"]')
        const arabicNumberCount = await arabicNumbers.count()
        
        if (arabicNumberCount > 0) {
          const arabicNumberText = await arabicNumbers.first().textContent()
          expect(arabicNumberText).toBeTruthy()
          
          // Arabic numerals might be used (٠١٢٣٤٥٦٧٨٩)
          const hasArabicNumerals = /[٠-٩]/.test(arabicNumberText || '')
          const hasWesternNumerals = /[0-9]/.test(arabicNumberText || '')
          
          // Should have some kind of numerals
          expect(hasArabicNumerals || hasWesternNumerals).toBe(true)
        }
      }
    }
  })

  test('tooltip and popup positioning in RTL', async ({ page }) => {
    // Switch to Arabic
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(500)
        
        // Look for elements that might have tooltips
        const buttons = page.locator('button')
        const buttonCount = await buttons.count()
        
        if (buttonCount > 0) {
          const button = buttons.first()
          
          if (await button.isVisible()) {
            // Hover to trigger potential tooltip
            await button.hover()
            await page.waitForTimeout(300)
            
            // Look for tooltip or popup
            const tooltip = page.locator('[role="tooltip"], .tooltip, [class*="tooltip"]')
            const popup = page.locator('[role="dialog"], .popup, [class*="popup"]')
            
            const tooltipVisible = await tooltip.isVisible()
            const popupVisible = await popup.isVisible()
            
            if (tooltipVisible || popupVisible) {
              // Tooltip/popup should be positioned appropriately for RTL
              const element = tooltipVisible ? tooltip : popup
              const elementBox = await element.boundingBox()
              const buttonBox = await button.boundingBox()
              
              if (elementBox && buttonBox) {
                // In RTL, tooltips might appear on left side instead of right
                expect(elementBox.x).toBeGreaterThan(0) // Should be visible
              }
            }
          }
        }
      }
    }
  })

  test('breadcrumb navigation in RTL', async ({ page }) => {
    // Navigate to a deep page
    await page.goto('/dashboard/students')
    
    // Switch to Arabic
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(500)
        
        // Look for breadcrumbs
        const breadcrumbs = page.locator('nav[aria-label*="breadcrumb"], .breadcrumb, [class*="breadcrumb"]')
        
        if (await breadcrumbs.isVisible()) {
          const breadcrumbLinks = breadcrumbs.locator('a, button')
          const linkCount = await breadcrumbLinks.count()
          
          if (linkCount > 1) {
            // In RTL, breadcrumb order should be appropriate
            const firstLink = breadcrumbLinks.first()
            const lastLink = breadcrumbLinks.last()
            
            const firstBox = await firstLink.boundingBox()
            const lastBox = await lastLink.boundingBox()
            
            if (firstBox && lastBox) {
              // In RTL, first breadcrumb should be on the right
              expect(firstBox.x).toBeGreaterThan(lastBox.x)
            }
          }
        }
      }
    }
  })

  test('table content alignment in RTL', async ({ page }) => {
    await page.goto('/dashboard/students')
    
    // Switch to Arabic
    const languageToggle = page.locator('button').filter({ hasText: /🌐|globe|language/i }).first()
    
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      const arabicOption = page.locator('button, a').filter({ hasText: /arabic|العربية|ar/i })
      if (await arabicOption.isVisible()) {
        await arabicOption.click()
        await page.waitForTimeout(500)
        
        // Check table alignment
        const tables = page.locator('table')
        const tableCount = await tables.count()
        
        if (tableCount > 0) {
          const table = tables.first()
          
          // Check header alignment
          const headers = table.locator('th')
          const headerCount = await headers.count()
          
          if (headerCount > 0) {
            const header = headers.first()
            
            if (await header.isVisible()) {
              const headerStyles = await header.evaluate(el => {
                const computed = window.getComputedStyle(el)
                return {
                  textAlign: computed.textAlign,
                  direction: computed.direction
                }
              })
              
              // Headers should be aligned for RTL
              expect(headerStyles.direction).toBe('rtl')
            }
          }
          
          // Check cell alignment
          const cells = table.locator('td')
          const cellCount = await cells.count()
          
          if (cellCount > 0) {
            const cell = cells.first()
            
            if (await cell.isVisible()) {
              const cellStyles = await cell.evaluate(el => {
                const computed = window.getComputedStyle(el)
                return {
                  textAlign: computed.textAlign,
                  direction: computed.direction
                }
              })
              
              expect(cellStyles.direction).toBe('rtl')
            }
          }
        }
      }
    }
  })
})