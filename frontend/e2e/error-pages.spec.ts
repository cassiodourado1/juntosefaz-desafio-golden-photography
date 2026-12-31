import { test, expect, type Page } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

async function styles(page: Page, root: string) {
  return page.locator(root).evaluate((element) => {
    const selectors = [
      '.eyebrow',
      '.heading--large',
      '.copy',
      '.alert--error',
      '.button--primary',
      '.button--outline',
    ]
    const properties = [
      'font-family',
      'font-size',
      'font-weight',
      'line-height',
      'letter-spacing',
      'color',
      'background-color',
      'border-left-color',
      'border-left-width',
      'border-radius',
      'min-height',
      'padding-top',
      'padding-left',
    ]
    return selectors.map((selector) => {
      const node = element.querySelector(selector)
      if (!node) throw new Error('Elemento ausente: ' + selector)
      const style = getComputedStyle(node)
      return properties.map((property) => style.getPropertyValue(property))
    })
  })
}

for (const [path, code, title, action, destination] of [
  ['/endereco-que-nao-existe', 404, 'Página não encontrada.', 'Ver a galeria', '/#galeria'],
  ['/erro', 500, 'Algo não saiu como esperado.', 'Voltar ao início', '/'],
] as const) {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1440, 900],
  ] as const) {
    test(`${code} segue o guia e permite navegar em ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/style-guide')
      const guide = await styles(page, '.guide__main')
      await page.goto(path)
      await expect(page.getByText('Erro ' + code)).toBeVisible()
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
      await expect(page.getByRole('alert')).toBeVisible()
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(250, 249, 245)')
      expect(await styles(page, '.error-page')).toEqual(guide)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )

      const home = page.getByRole('link', { name: 'Voltar ao início', exact: true })
      const gallery = page.getByRole('link', { name: 'Ver a galeria', exact: true })
      for (const link of [home, gallery]) {
        await expect(link).toHaveCSS('border-radius', '0px')
        await expect(link).toHaveCSS('min-height', '48px')
      }
      await page.getByRole('link', { name: action, exact: true }).click()
      await expect(page).toHaveURL(destination)
    })
  }

  test(`${code} mantém as cores de hover e o foco pelo teclado`, async ({ page }) => {
    await page.goto(path)
    const home = page.getByRole('link', { name: 'Voltar ao início', exact: true })
    const gallery = page.getByRole('link', { name: 'Ver a galeria', exact: true })
    await home.hover()
    await expect(home).toHaveCSS('background-color', 'rgb(119, 88, 32)')
    await gallery.hover()
    await expect(gallery).toHaveCSS('background-color', 'rgb(34, 35, 30)')
    await expect(gallery).toHaveCSS('color', 'rgb(255, 255, 255)')
    await gallery.press('Shift+Tab')
    await expect(home).toBeFocused()
    await expect(home).toHaveCSS('outline-color', 'rgb(137, 99, 38)')
  })
}
