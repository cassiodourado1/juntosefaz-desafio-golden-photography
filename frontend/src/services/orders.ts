import { api } from './api'

export class OrderError extends Error {}

export interface Customer {
  customerName: string
  customerEmail: string
}

export interface PendingOrder {
  id: string
  accessToken: string
  status: 'PENDING'
  total: string
  createdAt: string
}

export async function createOrder(customer: Customer, productIds: string[]): Promise<PendingOrder> {
  const response = await fetch(`${api}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: customer.customerName,
      customerEmail: customer.customerEmail,
      productIds,
    }),
  })

  if (response.status === 400)
    throw new OrderError('Confira seus dados e as fotografias selecionadas.')
  if (response.status === 409) {
    throw new OrderError('Uma ou mais fotografias estão indisponíveis. Revise o carrinho.')
  }
  if (!response.ok) throw new OrderError('Não foi possível criar o pedido. Tente novamente.')

  const order = await response.json()
  if (
    typeof order?.id !== 'string' ||
    !order.id ||
    typeof order.accessToken !== 'string' ||
    !order.accessToken ||
    order.status !== 'PENDING' ||
    typeof order.total !== 'string' ||
    !/^\d+\.\d{2}$/.test(order.total) ||
    typeof order.createdAt !== 'string'
  ) {
    throw new OrderError('Não foi possível confirmar os dados do pedido.')
  }
  return order
}
