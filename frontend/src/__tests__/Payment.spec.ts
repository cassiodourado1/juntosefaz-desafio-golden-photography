import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import router from '@/router'
import Payment from '@/pages/Payment.vue'
import { savePaymentOrder } from '@/services/payments'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

it.each([
  ['APPROVED', 'Aprovado', 'success'],
  ['DECLINED', 'Recusado', 'error'],
  ['CANCELED', 'Cancelado', ''],
  ['EXPIRED', 'Expirado', ''],
  ['FAILED', 'Falha', 'error'],
])('atualiza o Pix para %s e interrompe as consultas', async (status, label, variant) => {
  vi.useFakeTimers()
  const orderId = 'pedido-' + status
  savePaymentOrder({
    id: orderId,
    accessToken: 'teste',
    status: 'PENDING',
    total: '0.01',
    createdAt: new Date().toISOString(),
    photos: [],
    paymentId: 'primeiro',
  })
  const pix = { id: 'primeiro', amount: '0.01', status: 'PENDING', pixCode: 'teste' }
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(pix))
    .mockResolvedValueOnce(Response.json({ ...pix, status, pixCode: null }))
    .mockImplementation(async (input) =>
      String(input).endsWith('/downloads')
        ? Response.json([])
        : Response.json({ ...pix, id: 'novo' }),
    )
  vi.stubGlobal('fetch', request)
  const page = mount(Payment, { props: { orderId }, global: { plugins: [createPinia(), router] } })
  await vi.advanceTimersByTimeAsync(0)
  expect(request.mock.calls[0]?.[1]?.method).toBe('GET')
  expect(page.get('.badge--pending').text()).toBe('Pendente')
  await vi.advanceTimersByTimeAsync(15000)
  expect(request).toHaveBeenCalledTimes(status === 'APPROVED' ? 3 : 2)
  expect(page.find('.payment__qr').exists()).toBe(false)
  expect(page.get('.badge').text()).toBe(label)
  expect(page.get('.badge').classes()).toEqual(variant ? ['badge', 'badge--' + variant] : ['badge'])
  expect(page.get('.alert').classes()).toEqual(variant ? ['alert', 'alert--' + variant] : ['alert'])
  const retry = page.find('.payment button')
  expect(retry.exists()).toBe(status !== 'APPROVED')
  let retryMethod: string | undefined
  let retryBadge: string | undefined
  if (status !== 'APPROVED') {
    await retry.trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    retryMethod = request.mock.calls[2]?.[1]?.method
    retryBadge = page.get('.badge--pending').text()
  }
  expect(retryMethod).toBe(status === 'APPROVED' ? undefined : 'POST')
  expect(retryBadge).toBe(status === 'APPROVED' ? undefined : 'Pendente')
})

it('recupera a recusa de uma sessão sem ID do Pix sem gerar nova cobrança', async () => {
  vi.useFakeTimers()
  const orderId = 'pedido-anterior'
  sessionStorage.setItem(
    'golden:payment:' + orderId,
    JSON.stringify({
      id: orderId,
      accessToken: 'teste',
      total: '89.90',
      photos: [],
    }),
  )
  const request = vi.fn<typeof fetch>().mockResolvedValueOnce(
    Response.json({
      id: 'original',
      status: 'DECLINED',
      amount: '89.90',
      pixCode: null,
    }),
  )
  vi.stubGlobal('fetch', request)
  const page = mount(Payment, { props: { orderId }, global: { plugins: [createPinia(), router] } })
  await vi.advanceTimersByTimeAsync(10000)
  expect(request).toHaveBeenCalledTimes(1)
  expect(request).toHaveBeenCalledWith(
    expect.stringMatching(/payments\/latest$/),
    expect.objectContaining({ method: 'GET' }),
  )
  expect(page.get('.badge--error').text()).toBe('Recusado')
  expect(page.get('.payment button').text()).toBe('Gerar novo Pix')
})

it('lista e baixa as fotografias depois do pagamento aprovado', async () => {
  const orderId = 'pedido-download'
  savePaymentOrder({
    id: orderId,
    accessToken: 'teste',
    status: 'PENDING',
    total: '89.90',
    createdAt: new Date().toISOString(),
    photos: [],
    paymentId: 'primeiro',
  })
  const pix = { id: 'primeiro', amount: '89.90', status: 'APPROVED', pixCode: null }
  const download = { productId: 'foto-1', title: 'Branco sobre azul', fileName: 'branco.jpg' }
  const request = vi.fn<typeof fetch>().mockImplementation(async (input) => {
    const url = String(input)
    if (url.endsWith('/downloads')) return Response.json([download])
    if (url.endsWith('/downloads/foto-1'))
      return new Response('arquivo', { headers: { 'Content-Type': 'image/jpeg' } })
    return Response.json(pix)
  })
  vi.stubGlobal('fetch', request)
  const createObjectURL = vi.fn<() => string>(() => 'blob:foto')
  vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL: vi.fn<() => void>() })
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const page = mount(Payment, { props: { orderId }, global: { plugins: [createPinia(), router] } })
  await vi.waitFor(() => expect(page.text()).toContain('Suas fotografias'))
  await vi.waitFor(() => expect(page.text()).toContain('Branco sobre azul'))
  await page.get('.payment__download button').trigger('click')
  await vi.waitFor(() => expect(click).toHaveBeenCalled())
  expect(createObjectURL).toHaveBeenCalled()
  expect(request).toHaveBeenCalledWith(
    expect.stringMatching(/downloads\/foto-1$/),
    expect.objectContaining({ headers: { Authorization: 'Bearer teste' } }),
  )
})
