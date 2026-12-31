import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import CustomerForm from '@/components/checkout/CustomerForm.vue'

enableAutoUnmount(afterEach)

describe('Identificação do comprador', () => {
  it('bloqueia o envio e foca o primeiro campo inválido', async () => {
    const wrapper = mount(CustomerForm, { attachTo: document.body })
    const name = wrapper.get('#customer-name')
    await name.setValue('   ')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(2)
    expect(document.activeElement).toBe(name.element)
    expect(name.attributes('aria-describedby')).toBe('name-error')
    expect(wrapper.get('#email-error').text()).toBe('Informe seu e-mail.')
    await name.setValue('Ana')
    await wrapper.get('form').trigger('submit')
    expect(document.activeElement).toBe(wrapper.get('#customer-email').element)
    expect(wrapper.find('#name-error').exists()).toBe(false)
  })

  it('indica e-mail inválido ao sair do campo e remove o erro ao corrigir', async () => {
    const wrapper = mount(CustomerForm)
    const email = wrapper.get('#customer-email')
    await email.setValue('ana@exemplo')
    await email.trigger('blur')
    expect(email.attributes('aria-describedby')).toBe('email-error')
    expect(wrapper.get('#email-error').text()).toContain('nome@exemplo.com')
    await email.setValue('ana@example.com')
    expect(email.attributes('aria-invalid')).toBe('false')
    expect(email.attributes('aria-describedby')).toBeUndefined()
    expect(wrapper.find('#email-error').exists()).toBe(false)
  })

  it('impede novo envio enquanto o pedido está sendo processado', async () => {
    const wrapper = mount(CustomerForm)
    await wrapper.get('#customer-name').setValue('Ana Silva')
    await wrapper.get('#customer-email').setValue('ana@example.com')
    await wrapper.setProps({ busy: true })
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.findAll('input:disabled')).toHaveLength(2)
  })

  it('entrega apenas o nome e o e-mail validados', async () => {
    const wrapper = mount(CustomerForm)
    await wrapper.get('#customer-name').setValue('  Ana Silva  ')
    await wrapper.get('#customer-email').setValue('ana@example.com')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('confirm')).toEqual([
      [{ customerName: 'Ana Silva', customerEmail: 'ana@example.com' }],
    ])
  })
})
