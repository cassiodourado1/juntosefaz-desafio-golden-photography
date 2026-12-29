import { test, expect } from '@playwright/test'

test('apresenta a página inicial da Golden Photography em português', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle('Golden Photography')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  await expect(page.getByRole('heading', { level: 1, name: 'Golden Photography' })).toBeVisible()
})
