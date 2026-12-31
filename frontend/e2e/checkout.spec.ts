import { expect, test, type Page } from '@playwright/test'

const photo = {
  id: '655e402e-12cb-4b17-9107-33d22849607e',
  title: 'Florada da Caatinga',
  slug: 'branco-sobre-azul',
  price: '89.90',
  previewUrl: '/images/catalog/branco-sobre-azul.webp',
  altText: 'Barriguda em flor',
  width: 2256,
  height: 4000,
  collections: [{ name: 'Caatinga', slug: 'caatinga' }],
}
const order = {
  id: '36cd1554-97d4-4ffa-8095-bc10077c5eb4',
  accessToken: 'chave-teste',
  status: 'PENDING',
  total: '89.90',
  createdAt: '2026-12-30T12:00:00Z',
}

test.use({ reducedMotion: 'reduce' })

test.beforeEach(async ({ page }) => {
  await page.route('**/api/orders/*/payments/pix', (route) =>
    route.fulfill({
      status: 201,
      json: { id: 'pix', status: 'PENDING', amount: order.total, pixCode: 'codigo-teste' },
    }),
  )
  await page.route('**/api/products/' + photo.slug, (route) => route.fulfill({ json: photo }))
  await page.route('**/api/orders', (route) => route.fulfill({ status: 201, json: order }))
})

async function openCheckout(page: Page) {
  await page.goto('/fotografias/caatinga/' + photo.slug)
  await page.getByRole('button', { name: /Adicionar ao carrinho/ }).click()
  await page.getByRole('button', { name: 'Finalizar compra' }).click()
  await expect(page).toHaveURL('/checkout')
  await expect(page.getByRole('main')).toContainText(photo.title)
}

async function identify(page: Page) {
  await page.getByLabel('Nome', { exact: true }).fill('Ana Silva')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@example.com')
}

test('envia apenas a identificação e os IDs e exibe o total confirmado pelo servidor', async ({
  page,
}) => {
  await page.route('**/api/orders/*/payments/pix', (route) =>
    route.fulfill({
      status: 201,
      json: { id: 'pix', status: 'PENDING', amount: '79.90', pixCode: 'codigo-teste' },
    }),
  )
  await page.route('**/api/orders', (route) =>
    route.fulfill({ status: 201, json: { ...order, total: '79.90' } }),
  )
  await openCheckout(page)
  const confirm = page.getByRole('button', { name: 'Confirmar pedido' })
  await confirm.click()
  await expect(page.getByLabel('Nome', { exact: true })).toBeFocused()
  await expect(page.getByRole('alert')).toHaveCount(2)
  await identify(page)
  const sent = page.waitForRequest('**/api/orders')
  await confirm.click()
  const request = await sent
  expect(request.method()).toBe('POST')
  expect(request.postDataJSON()).toEqual({
    customerName: 'Ana Silva',
    customerEmail: 'ana@example.com',
    productIds: [photo.id],
  })
  await expect(page.getByRole('status')).toContainText('Aguardando pagamento')
  await expect(page.getByRole('main')).toContainText('R$ 79,90')
  await expect(page.getByRole('button', { name: 'Carrinho 0' })).toBeVisible()
  await expect(confirm).toHaveCount(0)
})

test('preserva os dados e o carrinho quando a foto fica indisponível', async ({ page }) => {
  await page.route('**/api/orders', (route) => route.fulfill({ status: 409 }))
  await openCheckout(page)
  await identify(page)
  const confirm = page.getByRole('button', { name: 'Confirmar pedido' })
  await confirm.click()
  await expect(page.getByRole('alert')).toContainText('indisponíveis')
  await expect(page.getByLabel('E-mail', { exact: true })).toHaveValue('ana@example.com')
  await expect(page.getByRole('button', { name: 'Carrinho 1' })).toBeVisible()
  await expect(confirm).toBeEnabled()
})

test('não permite confirmar um carrinho vazio', async ({ page }) => {
  await page.goto('/checkout')
  await expect(page.getByRole('status')).toHaveText('Seu carrinho está vazio.')
  await expect(page.getByRole('button', { name: 'Confirmar pedido' })).toHaveCount(0)
})

test.describe('Checkout no celular', () => {
  test.use({ hasTouch: true })

  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
  ] as const) {
    test(`confirma por toque em ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openCheckout(page)
      for (const target of [
        page.getByRole('link', { name: 'Golden Photography' }),
        page.getByRole('link', { name: 'Início', exact: true }),
        page.getByRole('link', { name: /Voltar à galeria/ }),
        page.getByRole('contentinfo').getByRole('button'),
      ]) {
        const box = await target.boundingBox()
        expect(box?.height).toBeGreaterThanOrEqual(44)
        expect(box?.width).toBeGreaterThanOrEqual(44)
      }
      const email = page.getByLabel('E-mail', { exact: true })
      await expect(email).toHaveCSS('border-top-color', 'rgb(139, 136, 126)')
      await expect(email).toHaveCSS('font-size', '16px')
      await identify(page)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
      await page.getByRole('button', { name: 'Confirmar pedido' }).tap()
      await expect(page.getByRole('status')).toContainText('Aguardando pagamento')
      await expect(page.getByRole('main')).toContainText('R$ 89,90')
    })
  }
})
