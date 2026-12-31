import { api } from './api'
import type { PaymentOrder } from './payments'

export interface Download {
  productId: string
  title: string
  fileName: string
}

export class DownloadError extends Error {}

export async function listDownloads(order: PaymentOrder, signal: AbortSignal): Promise<Download[]> {
  const response = await fetch(`${api}/orders/${encodeURIComponent(order.id)}/downloads`, {
    headers: { Authorization: `Bearer ${order.accessToken}` },
    signal,
  })
  if (!response.ok) throw new DownloadError('Não foi possível liberar os downloads agora.')
  const data = await response.json()
  if (
    !Array.isArray(data) ||
    data.some(
      (item) =>
        typeof item?.productId !== 'string' ||
        !item.productId ||
        typeof item.title !== 'string' ||
        typeof item.fileName !== 'string' ||
        !item.fileName,
    )
  )
    throw new DownloadError('Não foi possível conferir os downloads.')
  return data
}

export async function downloadPhoto(order: PaymentOrder, download: Download) {
  const response = await fetch(
    `${api}/orders/${encodeURIComponent(order.id)}/downloads/${encodeURIComponent(download.productId)}`,
    { headers: { Authorization: `Bearer ${order.accessToken}` } },
  )
  if (!response.ok) throw new DownloadError('Não foi possível baixar a fotografia agora.')
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = download.fileName
  link.click()
  URL.revokeObjectURL(url)
}
