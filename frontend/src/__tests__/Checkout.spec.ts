import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '@/App.vue'
import { useCartStore } from '@/stores/cart'
import router from '@/router'

enableAutoUnmount(afterEach)
afterEach(() => {
  sessionStorage.clear()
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
  const wrapper = mount(App, { global: { plugins: [pinia, router] } })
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
    request.mockResolvedValueOnce(
      Response.json({ id: 'pix', status: 'PENDING', amount: '79.90', pixCode: 'codigo-teste' }),
    )
    finish(
      Response.json(
        {
          id: '1',
          accessToken: 'chave-teste',
          status: 'PENDING',
          total: '79.90',
          createdAt: new Date().toISOString(),
        },
        { status: 201 },
      ),
    )
    await flushPromises()
    await vi.waitFor(() => expect(wrapper.text()).toContain('Aguardando pagamento'))
    expect(router.currentRoute.value.fullPath).toBe('/pagamento/1')
    expect(request.mock.calls[1]).toEqual([
      expect.stringMatching(/orders\/1\/payments\/pix$/),
      expect.objectContaining({ method: 'POST', headers: { Authorization: 'Bearer chave-teste' } }),
    ])
    expect(wrapper.get('.payment__summary').text()).toContain('79,90')
    expect(wrapper.get('.payment__photo').text()).toContain(photo.title)
    expect(wrapper.find('svg[aria-label="QR Code do Pix"]').exists()).toBe(true)
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    await wrapper.get('.payment__actions button').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('codigo-teste')
    expect(wrapper.text()).toContain('Código Pix copiado.')
    expect(wrapper.find('main form').exists()).toBe(false)
    expect(cart.items).toHaveLength(0)
  })

  it('bloqueia Pix com total divergente e permite tentar novamente sem recriar o pedido', async () => {
    const { wrapper, form } = await openCheckout()
    const order = {
      id: '2',
      accessToken: 'chave',
      status: 'PENDING',
      total: '89.90',
      createdAt: new Date().toISOString(),
    }
    const pix = { id: 'pix', status: 'PENDING', amount: '89.90', pixCode: 'codigo' }
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(order))
      .mockResolvedValueOnce(Response.json({ ...pix, amount: '0.01' }))
      .mockResolvedValueOnce(Response.json(pix))
    vi.stubGlobal('fetch', request)
    await form.trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('conferir os dados do Pix'))
    expect(wrapper.find('.payment__qr').exists()).toBe(false)
    await wrapper.get('.payment button').trigger('click')
    await flushPromises()
    expect(request.mock.calls[2]?.[0]).toEqual(request.mock.calls[1]?.[0])
    expect(request.mock.calls[2]?.[1]?.method).toBe('POST')
    vi.stubGlobal('navigator', { clipboard: undefined })
    await wrapper.get('.payment__actions button').trigger('click')
    expect(wrapper.text()).toContain('manualmente')
    const input = wrapper.get<HTMLInputElement>('.payment__actions input').element
    expect(input.value.slice(input.selectionStart!, input.selectionEnd!)).toBe(pix.pixCode)
    await router.push('/pagamento/outro')
    await flushPromises()
    expect(wrapper.text()).toContain('Pedido indisponível')
    expect(request).toHaveBeenCalledTimes(3)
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
