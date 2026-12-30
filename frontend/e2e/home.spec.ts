import { test, expect } from '@playwright/test'

test('navega pela coleção, amplia a fotografia e abre a apresentação do autor', async ({
  page,
}) => {
  const collection = {
    id: '1',
    name: 'Caatinga',
    slug: 'caatinga',
    description: 'O sertão em flor',
  }
  const photo = {
    id: '1',
    title: 'Branco sobre azul',
    price: '49.90',
    previewUrl: '/images/catalog/branco-sobre-azul.webp',
    altText: 'Árvore florida',
    collections: [collection],
    isFeatured: true,
  }
  await page.route('**/api/products', (route) =>
    route.fulfill({
      json: [photo, { ...photo, id: '2', title: 'Outra obra', collections: [], isFeatured: false }],
    }),
  )
  await page.route('**/api/collections', (route) => route.fulfill({ json: [collection] }))
  await page.goto('/')
  await expect(page).toHaveTitle('Golden Photography')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  await expect(page.getByRole('heading', { level: 1, name: 'O sertão em flor' })).toBeVisible()
  await page.getByRole('link', { name: 'Explorar coleção' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('listitem').getByRole('button').click()
  await expect(page.getByRole('dialog', { name: photo.title })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Todas' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(2)
  await page.getByRole('button', { name: 'Sobre o fotógrafo' }).click()
  await expect(page.getByRole('dialog', { name: 'Cassio Dourado' })).toBeVisible()
  await page.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
