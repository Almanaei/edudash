import { test, expect } from '@playwright/test'

test('can add a course and return to courses list', async ({ page }) => {
  // navigate to add course page
  await page.goto('/dashboard/courses/add')

  // Fill the form
  await page.fill('[data-testid="course-name"]', 'Playwright Course')
  await page.fill('[data-testid="course-name-ar"]', 'دورة بلاي رايت')
  await page.fill('[data-testid="course-code"]', 'C-TEST-001')
  await page.fill('[data-testid="course-duration"]', '10')
  await page.fill('[data-testid="course-fee"]', '100')
  await page.fill('[data-testid="course-max"]', '30')

  // Select level (simple selection via keyboard)
  await page.click('[data-testid="course-level"]')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')

  // Submit
  await page.click('[data-testid="submit-course-button"]')

  // Expect navigation back to courses
  await page.waitForURL('/dashboard/courses')
  await expect(page.locator('h1')).toContainText('Courses')
})
