import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '../App.vue'
import router from '../router'

async function mountAt(path: string) {
  await router.push(path)
  return mount(App, { global: { plugins: [createPinia(), router] } })
}

describe('Páginas de erro', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(['/endereco-que-nao-existe', '/erro'])(
    'usa os componentes do guia em %s',
    async (path) => {
      const wrapper = await mountAt(path)
      const page = wrapper.get('main .error-page')
      expect(page.get('.eyebrow').text()).toMatch(/^Erro (404|500)$/)
      expect(page.get('h1').classes()).toEqual(['heading', 'heading--large'])
      expect(page.get('p.copy').text()).not.toBe('')
      expect(page.get('[role="alert"]').classes()).toEqual(['alert', 'alert--error'])
      expect(page.get('a[href="/"]').classes()).toContain('button--primary')
      expect(page.get('a[href="/#galeria"]').classes()).toContain('button--outline')
      wrapper.unmount()
    },
  )

  it('mostra 404 em rota inexistente com volta para início e galeria', async () => {
    const wrapper = await mountAt('/endereco-que-nao-existe')
    expect(wrapper.text()).toContain('Erro 404')
    expect(wrapper.get('h1').text()).toBe('Página não encontrada.')
    expect(wrapper.get('.error-page a[href="/"]').text()).toContain('Voltar ao início')
    expect(wrapper.get('.error-page a[href="/#galeria"]').text()).toContain('Ver a galeria')
    wrapper.unmount()
  })

  it('mostra 500 na rota de erro', async () => {
    const wrapper = await mountAt('/erro')
    expect(wrapper.text()).toContain('Erro 500')
    expect(wrapper.get('h1').text()).toBe('Algo não saiu como esperado.')
    expect(wrapper.get('[role="alert"]').text()).toContain('volte ao início')
    wrapper.unmount()
  })
})
