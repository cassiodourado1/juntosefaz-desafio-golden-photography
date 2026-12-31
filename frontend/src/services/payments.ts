import { api } from './api'
import type { PendingOrder } from './orders'

export interface PaymentOrder extends PendingOrder {
  paymentId?: string
  resume?: boolean
  photos: { title: string; previewUrl: string }[]
}

const key = (id: string) => 'golden:payment:' + id
let current: PaymentOrder | undefined

export function savePaymentOrder(order: PaymentOrder) {
  current = order
  try {
    sessionStorage.setItem(key(order.id), JSON.stringify(order))
  } catch {
    // A navegação continua em memória se o navegador bloquear o armazenamento.
  }
}

export function getPaymentOrder(id: string): PaymentOrder | undefined {
  if (current?.id === id) return current
  try {
    const order = JSON.parse(sessionStorage.getItem(key(id)) ?? 'null')
    if (order?.id === id && order.accessToken && Array.isArray(order.photos))
      return { ...order, resume: !order.paymentId }
  } catch {
    return undefined
  }
}

export class PixError extends Error {}

const statuses = ['PENDING', 'APPROVED', 'DECLINED', 'CANCELED', 'EXPIRED', 'FAILED'] as const

export interface Payment {
  id: string
  status: (typeof statuses)[number]
  pixCode: string | null
  canSimulate: boolean
}

export async function requestPix(order: PaymentOrder, signal: AbortSignal): Promise<Payment> {
  const { paymentId } = order
  const resume = !paymentId && order.resume
  const path = paymentId ? encodeURIComponent(paymentId) : resume ? 'latest' : 'pix'
  const response = await fetch(`${api}/orders/${encodeURIComponent(order.id)}/payments/${path}`, {
    method: paymentId || resume ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${order.accessToken}` },
    signal,
  })
  if (resume && response.status === 404) return requestPix({ ...order, resume: false }, signal)
  if (response.status === 401) throw new PixError('Acesso ao pedido indisponível nesta sessão.')
  if (response.status === 409)
    throw new PixError('Não foi possível gerar o Pix para este pedido agora.')
  if (!response.ok) throw new PixError('Não foi possível consultar o Pix. Tente novamente.')
  return parsePayment(await response.json(), order)
}

export async function simulateApproval(order: PaymentOrder, signal: AbortSignal) {
  if (!order.paymentId) throw new PixError('Pix indisponível.')
  const path = encodeURIComponent(order.paymentId) + '/simulate-approval'
  const response = await fetch(`${api}/orders/${encodeURIComponent(order.id)}/payments/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${order.accessToken}` },
    signal,
  })
  if (!response.ok) throw new PixError('Não foi possível simular o pagamento. Tente novamente.')
  const result = parsePayment(await response.json(), order)
  if (result.status !== 'APPROVED') throw new PixError('O pagamento não foi confirmado.')
  return result
}

function parsePayment(data: Payment & { amount: string }, order: PaymentOrder): Payment {
  const { paymentId, resume } = order
  if (
    typeof data?.id !== 'string' ||
    !data.id ||
    (paymentId ? data.id !== paymentId : !resume && data.status !== 'PENDING') ||
    !statuses.includes(data.status) ||
    data.amount !== order.total ||
    (data.status === 'PENDING' && (typeof data.pixCode !== 'string' || !data.pixCode.trim()))
  )
    throw new PixError('Não foi possível conferir os dados do Pix.')
  return {
    id: data.id,
    canSimulate: data.canSimulate === true,
    status: data.status,
    pixCode: data.status === 'PENDING' ? data.pixCode : null,
  }
}
