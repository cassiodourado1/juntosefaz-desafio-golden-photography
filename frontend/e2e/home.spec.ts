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
  await page.getByRole('link', { name: 'Galeria', exact: true }).click()
  await page.getByRole('button', { name: collection.name }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  const zoom = page.getByRole('listitem').getByRole('button', { name: 'Ampliar Branco sobre azul' })
  await zoom.press('Enter')
  await expect(page.getByRole('dialog', { name: photo.title })).toBeVisible()
  const preview = page.getByRole('dialog', { name: photo.title })
  await expect(preview.getByRole('button', { name: 'Fechar' })).toBeFocused()
  await preview.getByRole('button', { name: /Adicionar ao carrinho/ }).press('Enter')
  const cart = page.getByRole('dialog', { name: 'Carrinho' })
  await expect(cart).toBeVisible()
  await expect(cart.getByRole('heading', { name: 'Carrinho' })).toBeFocused()
  await cart.getByRole('button', { name: 'Continuar explorando' }).click()
  await expect(preview.getByRole('button', { name: /Ver carrinho/ })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(zoom).toBeFocused()
  const openCart = page.getByRole('button', { name: 'Carrinho 1', exact: true })
  await openCart.press('Enter')
  await cart.getByRole('button', { name: 'Remover Branco sobre azul' }).click()
  await expect(cart.getByRole('status')).toContainText('Seu carrinho está vazio.')
  await expect(cart.getByRole('button', { name: 'Continuar explorando' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Carrinho 0', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Todas' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(2)
  const about = page.getByRole('button', { name: 'Sobre o fotógrafo' })
  await about.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cassio Dourado' })).toBeFocused()
  await expect(page.getByRole('dialog', { name: 'Cassio Dourado' })).toBeVisible()
  await page.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(about).toBeFocused()
})
