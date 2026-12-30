import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import Checkout from '@/pages/Checkout.vue'
import { useCartStore } from '@/stores/cart'
import router from '@/router'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const photo = {
  id: '655e402e-12cb-4b17-9107-33d22849607e',
  title: 'Florada da Caatinga',
  slug: 'branco-sobre-azul',
  price: '89.90',
  description: null,
  previewUrl: '/photo.webp',
  altText: 'Barriguda em flor',
  width: 2256,
  height: 4000,
  isFeatured: true,
  collections: [],
}

async function openCheckout() {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  await router.push('/checkout')
  const pinia = createPinia()
  const cart = useCartStore(pinia)
  cart.items = [photo]
  const wrapper = mount(Checkout, { global: { plugins: [pinia, router] } })
  await wrapper.get('#customer-name').setValue('Ana Silva')
  await wrapper.get('#customer-email').setValue('ana@example.com')
  return { cart, wrapper, form: wrapper.get('main form') }
}

describe('Checkout', () => {
  it('envia apenas dados do comprador e IDs uma vez e mostra o total da API', async () => {
    const { cart, wrapper, form } = await openCheckout()
    let finish!: (response: Response) => void
    const request = vi.fn<typeof fetch>(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    vi.stubGlobal('fetch', request)
    await form.trigger('submit')
    await form.trigger('submit')
    expect(request).toHaveBeenCalledTimes(1)
    const [url, options] = request.mock.calls[0]!
    expect(url).toMatch(/\/orders$/)
    expect(options?.method).toBe('POST')
    expect(JSON.parse(String(options?.body))).toEqual({
      customerName: 'Ana Silva',
      customerEmail: 'ana@example.com',
      productIds: [photo.id],
    })
    expect(form.get('button').attributes('disabled')).toBeDefined()
    expect(cart.items).toHaveLength(1)
    finish(
      Response.json(
        { id: '1', status: 'PENDING', total: '79.90', createdAt: new Date().toISOString() },
        { status: 201 },
      ),
    )
    await flushPromises()
    expect(wrapper.get('main [role="status"]').text()).toContain('Aguardando pagamento')
    expect(wrapper.get('.checkout__total').text()).toContain('79,90')
    expect(wrapper.find('main form').exists()).toBe(false)
    expect(cart.items).toHaveLength(0)
  })

  it.each([
    [400, 'Confira seus dados'],
    [409, 'indisponíveis'],
    [500, 'Não foi possível criar'],
  ] as const)('preserva o carrinho e os dados após erro %i', async (status, message) => {
    const { cart, form } = await openCheckout()
    vi.stubGlobal('fetch', async () => new Response(null, { status }))
    await form.trigger('submit')
    await flushPromises()
    expect(form.get('[role="alert"]').text()).toContain(message)
    expect(cart.items).toHaveLength(1)
    expect(form.get<HTMLInputElement>('#customer-name').element.value).toBe('Ana Silva')
    expect(form.get('button').attributes('disabled')).toBeUndefined()
  })
})
