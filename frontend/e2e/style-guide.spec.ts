import { test, expect } from '@playwright/test'

test('aplica os estilos do guia e mantém a identidade visual ao voltar à Home', async ({
  page,
}) => {
  await page.goto('/style-guide')

  const title = page.getByRole('heading', { level: 1, name: 'Guia de estilos' })
  await expect(title).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(250, 249, 245)')
  await expect(title.getByText('estilos')).toHaveCSS('color', 'rgb(137, 99, 38)')
  await expect(page.getByRole('button', { name: /^Copiar / })).toHaveCount(12)

  const add = page.getByRole('button', { name: 'Adicionar ao carrinho' })
  await expect(add).toHaveCSS('background-color', 'rgb(34, 35, 30)')
  await add.click()
  await expect(page.getByText('Carrinho de demonstração · 1 fotografia')).toBeVisible()
  await page.getByRole('button', { name: 'Reiniciar exemplos' }).click()
  await expect(page.getByText('Carrinho de demonstração · vazio')).toBeVisible()

  await page.getByRole('link', { name: 'Voltar ao início' }).click()
  await expect(page).toHaveURL('/')
  const brand = page.getByRole('link', { name: 'Golden Photography' })
  await expect(brand).toBeVisible()
  await expect(brand.locator('svg')).toHaveCSS('color', 'rgb(165, 125, 56)')
  await expect(page.getByRole('main')).toHaveCSS('font-family', 'Arial, sans-serif')
})
