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
const pix = {
  id: 'pix',
  status: 'PENDING',
  amount: order.total,
  pixCode: 'codigo-pix-teste',
}

test.use({ reducedMotion: 'reduce' })

test.beforeEach(async ({ page }) => {
  await page.route('**/api/orders/*/payments/*', (route) =>
    route.fulfill({ status: route.request().method() === 'POST' ? 201 : 200, json: pix }),
  )
  await page.route('**/api/products/' + photo.slug, (route) => route.fulfill({ json: photo }))
  await page.route('**/api/orders', (route) => route.fulfill({ status: 201, json: order }))
})

async function openPayment(page: Page) {
  await page.goto('/fotografias/caatinga/' + photo.slug)
  await page.getByRole('button', { name: /Adicionar ao carrinho/ }).click()
  await page.getByRole('button', { name: 'Finalizar compra' }).click()
  await expect(page).toHaveURL('/checkout')
  await page.getByLabel('Nome', { exact: true }).fill('Ana Silva')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@example.com')
  await page.getByRole('button', { name: 'Confirmar pedido' }).click()
  await expect(page).toHaveURL('/pagamento/' + order.id)
  await expect(page.getByRole('heading', { name: 'Pagamento via Pix' })).toBeVisible()
}

test('exibe QR Code, resumo e copia o código Pix', async ({ page }) => {
  await openPayment(page)
  await expect(page.getByRole('status')).toContainText('Aguardando pagamento via Pix.')
  await expect(page.getByRole('main')).toContainText('Pendente')
  await expect(page.getByRole('main')).toContainText('R$ 89,90')
  await expect(page.getByRole('heading', { name: 'Resumo do pedido' })).toBeVisible()
  await expect(page.getByRole('main')).toContainText(photo.title)
  await expect(page.getByRole('img', { name: 'QR Code do Pix' })).toBeVisible()
  await expect(page.getByLabel('Pix copia e cola')).toHaveValue(pix.pixCode)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          ;(window as unknown as { copiedPix?: string }).copiedPix = text
        },
      },
    })
  })
  await page.getByRole('button', { name: 'Copiar código Pix' }).click()
  await expect(page.getByText('Código Pix copiado.')).toBeVisible()
  expect(
    await page.evaluate(() => (window as unknown as { copiedPix?: string }).copiedPix),
  ).toBe(pix.pixCode)
})

async function mockDownloads(page: Page) {
  await page.route('**/api/orders/*/downloads', (route) =>
    route.fulfill({
      json: [{ productId: photo.id, title: photo.title, fileName: photo.slug + '.jpg' }],
    }),
  )
  await page.route('**/api/orders/*/downloads/*', (route) =>
    route.fulfill({
      contentType: 'image/jpeg',
      headers: { 'Content-Disposition': 'attachment; filename="' + photo.slug + '.jpg"' },
      body: 'arquivo-original',
    }),
  )
}

async function checkDownload(page: Page) {
  await expect(page.getByRole('status')).toContainText('Pagamento confirmado.', {
    timeout: 10000,
  })
  await expect(page.getByRole('main')).toContainText('Aprovado')
  await expect(page.getByRole('img', { name: 'QR Code do Pix' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Gerar novo Pix' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Suas fotografias' })).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar fotografia' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe(photo.slug + '.jpg')
}

test('simula o pagamento do Pix pendente e baixa a foto', async ({ page }) => {
  await mockDownloads(page)
  await page.route('**/api/orders/*/payments/*', (route) =>
    route.fulfill({ json: { ...pix, canSimulate: true } }),
  )
  await page.route('**/api/orders/*/payments/*/simulate-approval', async (route) => {
    expect(route.request().method()).toBe('POST')
    expect(route.request().headers().authorization).toBe('Bearer ' + order.accessToken)
    await route.fulfill({ json: { ...pix, status: 'APPROVED', pixCode: null } })
  })
  await openPayment(page)
  const confirm = page.getByRole('button', { name: 'Simular pagamento' })
  await expect(confirm).toBeVisible()
  await page.reload()
  await confirm.click()
  await checkDownload(page)
})

test('acompanha a aprovação do Pix pela consulta de status', async ({ page }) => {
  await page.route('**/api/orders/*/payments/*', (route) =>
    route.fulfill({
      status: route.request().method() === 'POST' ? 201 : 200,
      json:
        route.request().method() === 'POST'
          ? pix
          : { ...pix, status: 'APPROVED', pixCode: null },
    }),
  )
  await mockDownloads(page)
  await openPayment(page)
  await expect(page.getByRole('img', { name: 'QR Code do Pix' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Simular pagamento' })).toHaveCount(0)
  await checkDownload(page)
})

test('exibe a recusa e gera um novo Pix para o mesmo pedido', async ({ page }) => {
  let generated = 0
  await page.route('**/api/orders/*/payments/*', (route) => {
    if (route.request().method() === 'POST') {
      generated += 1
      return route.fulfill({
        status: 201,
        json: { ...pix, id: 'pix-' + generated, pixCode: 'codigo-pix-' + generated },
      })
    }
    return route.fulfill({ json: { ...pix, id: 'pix-1', status: 'DECLINED', pixCode: null } })
  })
  await openPayment(page)
  await expect(page.getByLabel('Pix copia e cola')).toHaveValue('codigo-pix-1')
  await expect(page.getByRole('status')).toContainText('Pagamento recusado.', {
    timeout: 10000,
  })
  await expect(page.getByRole('main')).toContainText('Recusado')
  await expect(page.getByRole('img', { name: 'QR Code do Pix' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Gerar novo Pix' }).click()
  await expect(page.getByRole('status')).toContainText('Aguardando pagamento via Pix.')
  await expect(page.getByRole('img', { name: 'QR Code do Pix' })).toBeVisible()
  await expect(page.getByLabel('Pix copia e cola')).toHaveValue('codigo-pix-2')
  expect(generated).toBe(2)
})

test.describe('Pagamento no celular', () => {
  test.use({ hasTouch: true })

  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
  ] as const) {
    test(`exibe o Pix por toque em ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/fotografias/caatinga/' + photo.slug)
      await page.getByRole('button', { name: /Adicionar ao carrinho/ }).tap()
      await page.getByRole('button', { name: 'Finalizar compra' }).tap()
      await expect(page).toHaveURL('/checkout')
      await page.getByLabel('Nome', { exact: true }).fill('Ana Silva')
      await page.getByLabel('E-mail', { exact: true }).fill('ana@example.com')
      await page.getByRole('button', { name: 'Confirmar pedido' }).tap()
      await expect(page).toHaveURL('/pagamento/' + order.id)
      await expect(page.getByRole('img', { name: 'QR Code do Pix' })).toBeVisible()
      await expect(page.getByLabel('Pix copia e cola')).toHaveValue(pix.pixCode)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
      await page.getByRole('button', { name: 'Copiar código Pix' }).tap()
      await expect(
        page.getByText(/Código Pix copiado\.|Copie o código selecionado manualmente\./),
      ).toBeVisible()
    })
  }
})
