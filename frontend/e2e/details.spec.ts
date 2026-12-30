import { expect, test } from '@playwright/test'

const collection = { id: '1', name: 'Caatinga', slug: 'caatinga', description: 'O sertão em flor' }
const photo = {
  id: '1',
  slug: 'branco-sobre-azul',
  title: 'Florada da Caatinga',
  description: 'A barriguda é uma das árvores símbolo da Caatinga.',
  price: '89.90',
  width: 2256,
  height: 4000,
  previewUrl: '/images/catalog/branco-sobre-azul.webp',
  altText: 'Barriguda em flor',
  collections: [collection],
  isFeatured: true,
}
const path = `/fotografias/${collection.slug}/${photo.slug}`

test.use({ reducedMotion: 'reduce' })

test.beforeEach(async ({ page }) => {
  await page.route('**/api/collections', (route) => route.fulfill({ json: [collection] }))
  await page.route('**/api/products', (route) => route.fulfill({ json: [photo] }))
  await page.route(`**/api/products/${photo.slug}`, (route) => route.fulfill({ json: photo }))
})

test('amplia pelo ícone e abre os detalhes pela foto em destaque', async ({ page }) => {
  await page.goto('/')
  const hero = page.getByRole('figure')
  await hero.getByRole('button', { name: 'Ampliar ' + photo.title }).click()
  const preview = page.getByRole('dialog', { name: photo.title })
  await expect(preview).toBeVisible()
  await preview.getByRole('button', { name: 'Fechar' }).click()
  await hero.getByRole('link', { name: 'Ver detalhes de ' + photo.title }).click()
  await expect(page).toHaveURL(path)
  const details = page.getByRole('article')
  await expect(details.getByRole('heading', { name: photo.title })).toBeVisible()
  await expect(details).toContainText(photo.description)
  await expect(details).toContainText('2256 × 4000 px')
  await expect(details).toContainText('R$ 89,90')
})

test('mantém o filtro e o carrinho ao voltar para a galeria', async ({ page }) => {
  await page.goto('/')
  const active = page.locator('nav a[aria-current="location"]')
  await expect(active).toHaveText('Início')
  const filter = page.getByRole('button', { name: collection.name, exact: true })
  await filter.click()
  const card = page.getByRole('listitem')
  await card.getByRole('link', { name: photo.title, exact: true }).click()
  await expect(page).toHaveURL(path)
  await expect(active).toHaveCount(0)
  await page.getByRole('button', { name: /Adicionar ao carrinho/ }).click()
  const cart = page.getByRole('dialog', { name: 'Carrinho' })
  await expect(cart).toContainText(photo.title)
  await cart.getByRole('button', { name: 'Continuar explorando' }).click()
  await page.getByRole('link', { name: /Voltar à galeria/ }).click()
  await expect(page).toHaveURL('/#galeria')
  await expect(active).toHaveText('Galeria')
  await expect(filter).toHaveAttribute('aria-pressed', 'true')
  await expect(filter).toBeInViewport()
  await expect(card.getByRole('button', { name: /Ver carrinho/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Carrinho 1', exact: true })).toBeVisible()
})

test('informa quando a fotografia não existe e permite voltar', async ({ page }) => {
  await page.route('**/api/products/inexistente', (route) => route.fulfill({ status: 404 }))
  await page.goto('/fotografias/caatinga/inexistente')
  await expect(page.getByRole('heading', { name: /Fotografia não encontrada/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Adicionar ao carrinho/ })).toHaveCount(0)
  await page.getByRole('link', { name: /Voltar à galeria/ }).click()
  await expect(page.getByRole('listitem')).toBeVisible()
})

test.describe('Detalhes no celular', () => {
  test.use({ hasTouch: true })

  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
  ] as const) {
    test(`abre pela galeria e adiciona ao carrinho em ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await page
        .getByRole('listitem')
        .getByRole('link', { name: /Ver detalhes/ })
        .tap()
      await expect(page).toHaveURL(path)
      const image = page.getByRole('img', { name: photo.altText })
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
      await page.getByRole('button', { name: /Adicionar ao carrinho/ }).tap()
      await expect(page.getByRole('dialog', { name: 'Carrinho' })).toContainText(photo.title)
    })
  }
})
