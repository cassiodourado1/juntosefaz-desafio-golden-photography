import { api } from './api'
import type { PendingOrder } from './orders'

interface PaymentOrder extends PendingOrder {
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
    if (order?.id === id && order.accessToken && Array.isArray(order.photos)) return order
  } catch {
    return undefined
  }
}

export class PixError extends Error {}

export async function createPix(order: PaymentOrder): Promise<{ id: string; pixCode: string }> {
  const response = await fetch(`${api}/orders/${encodeURIComponent(order.id)}/payments/pix`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${order.accessToken}` },
  })
  if (response.status === 401) throw new PixError('Acesso ao pedido indisponível nesta sessão.')
  if (response.status === 409)
    throw new PixError('Não foi possível gerar o Pix para este pedido agora.')
  if (!response.ok) throw new PixError('Não foi possível gerar o Pix. Tente novamente.')
  const payment = await response.json()
  if (
    !payment?.id ||
    payment.status !== 'PENDING' ||
    payment.amount !== order.total ||
    typeof payment.pixCode !== 'string' ||
    !payment.pixCode.trim()
  ) {
    throw new PixError('Não foi possível conferir os dados do Pix.')
  }
  return payment
}
