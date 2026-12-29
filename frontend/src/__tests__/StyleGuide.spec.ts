import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../App.vue'
import router from '../router'

async function mountGuide() {
  await router.push('/style-guide')
  return mount(App, { global: { plugins: [router] } })
}

describe('Guia de estilos', () => {
  it('carrega o guia pela rota e mantém um link para a home', async () => {
    const wrapper = await mountGuide()
    expect(wrapper.get('h1').text()).toBe('Guia de estilos')
    expect(wrapper.get('main a').attributes('href')).toBe('/')
    expect(wrapper.findAll('.swatch')).toHaveLength(12)
    wrapper.unmount()
  })

  it('permite testar e reiniciar a seleção e os campos', async () => {
    const wrapper = await mountGuide()
    await wrapper.get('.button--primary').trigger('click')
    expect(wrapper.text()).toContain('1 fotografia')
    const field = wrapper.get('#email')
    await field.setValue('invalido')
    await field.trigger('blur')
    expect(field.attributes('aria-invalid')).toBe('true')
    await field.setValue('teste@example.com')
    expect(wrapper.find('#email-error').exists()).toBe(false)
    await wrapper.get('.button--ghost').trigger('click')
    expect(wrapper.text()).toContain('Carrinho de demonstração · vazio')
    expect(wrapper.get<HTMLInputElement>('#email').element.value).toBe('')
    wrapper.unmount()
  })
})
