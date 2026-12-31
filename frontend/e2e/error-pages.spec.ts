import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

test('rota inexistente mostra 404 no Design System e volta à galeria', async ({ page }) => {
  await page.goto('/endereco-que-nao-existe')

  await expect(page.getByText('Erro 404')).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Página não encontrada.' }),
  ).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(250, 249, 245)')

  await page.getByRole('link', { name: 'Ver a galeria' }).click()
  await expect(page).toHaveURL('/#galeria')
})

test('rota de erro mostra 500 e volta ao início', async ({ page }) => {
  await page.goto('/erro')

  await expect(page.getByText('Erro 500')).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Algo não saiu como esperado.' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Voltar ao início' }).click()
  await expect(page).toHaveURL('/')
})

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
]) {
  test(`404 sem overflow horizontal em ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/endereco-que-nao-existe')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Página não encontrada.' }),
    ).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflow).toBe(false)
  })
}
