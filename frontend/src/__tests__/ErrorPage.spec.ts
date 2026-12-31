import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '../App.vue'
import router from '../router'

async function mountAt(path: string) {
  await router.push(path)
  return mount(App, { global: { plugins: [createPinia(), router] } })
}

describe('Páginas de erro', () => {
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
