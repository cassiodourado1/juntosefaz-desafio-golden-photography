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
    !data.length ||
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

export async function downloadPhoto(order: PaymentOrder, download: Download, signal: AbortSignal) {
  const response = await fetch(
    `${api}/orders/${encodeURIComponent(order.id)}/downloads/${encodeURIComponent(download.productId)}`,
    { headers: { Authorization: `Bearer ${order.accessToken}` }, signal },
  )
  if (!response.ok) throw new DownloadError('Não foi possível baixar a fotografia agora.')
  const file = await response.blob()
  signal.throwIfAborted()
  if (!file.size || file.type !== 'image/jpeg') throw new DownloadError('Arquivo indisponível.')
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = download.fileName
  link.click()
  URL.revokeObjectURL(url)
}
