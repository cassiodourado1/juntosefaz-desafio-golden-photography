import { test, expect, type Page } from '@playwright/test'

test.use({ hasTouch: true, reducedMotion: 'reduce' })

const collection = { id: '1', name: 'Caatinga', slug: 'caatinga', description: 'O sertão em flor' }
const photo = {
  id: '1',
  slug: 'branco-sobre-azul',
  title: 'Branco sobre azul',
  price: '89.90',
  previewUrl: '/images/catalog/branco-sobre-azul.webp',
  altText: 'Árvore florida',
  width: 2256,
  height: 4000,
  collections: [collection],
  isFeatured: true,
}

async function checkWidth(page: Page) {
  const overflow = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('dialog[open]')].map(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  )
  expect(Math.max(...overflow)).toBeLessThanOrEqual(1)
}

for (const [width, height] of [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [844, 390],
] as const) {
  test(`Home em ${width} × ${height} com toque`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.route('**/api/products', (route) =>
      route.fulfill({
        json: [
          photo,
          {
            ...photo,
            id: '2',
            slug: 'ultima-luz-na-estrada',
            title: 'Última luz na estrada',
            price: '84.90',
            isFeatured: false,
            previewUrl: '/images/catalog/ultima-luz-na-estrada.webp',
          },
        ],
      }),
    )
    await page.route('**/api/collections', (route) =>
      route.fulfill({
        json: [
          collection,
          { id: '2', name: 'Céu do Sertão', slug: 'ceu-do-sertao' },
          { id: '3', name: 'Estradas do Sertão', slug: 'estradas-do-sertao' },
        ],
      }),
    )
    await page.goto('/')
    const hero = page.getByRole('figure')
    await expect(hero).toBeVisible()
    await checkWidth(page)
    const buy = hero.getByRole('button', { name: /Adicionar ao carrinho/ })
    const image = hero.getByRole('link', { name: /Ver detalhes/ })
    const frame = await image.evaluate((element) => element.getBoundingClientRect().toJSON())
    const button = await buy.evaluate((element) => element.getBoundingClientRect().toJSON())
    expect(button.height).toBeGreaterThanOrEqual(44)
    expect(Math.abs(button.x + button.width / 2 - frame.x - frame.width / 2)).toBeLessThan(2)
    expect(button.y + button.height).toBeLessThanOrEqual(frame.y + frame.height)
    await page.getByRole('button', { name: 'Próxima foto' }).tap()
    await expect(hero).toContainText('84,90')
    await buy.tap()
    const cart = page.getByRole('dialog', { name: 'Carrinho' })
    await expect(cart).toContainText('Última luz na estrada')
    await checkWidth(page)
    await cart.getByRole('button', { name: /Remover/ }).tap()
    await cart.getByRole('button', { name: 'Continuar explorando' }).tap()
    await page.getByRole('link', { name: 'Galeria', exact: true }).tap()
    const filter = page.getByRole('button', { name: 'Caatinga' })
    await expect(filter).toHaveCSS('min-height', '44px')
    await filter.tap()
    await page
      .getByRole('listitem')
      .last()
      .getByRole('button', { name: /Ampliar/ })
      .tap()
    const modal = page.getByRole('dialog', { name: 'Última luz na estrada' })
    await expect(modal).toBeVisible()
    await checkWidth(page)
    await modal.getByRole('button', { name: 'Fechar' }).tap()
    await expect(modal).toHaveCount(0)
  })
}
