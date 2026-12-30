export interface Collection {
  id: string
  name: string
  slug: string
  description: string | null
}

export interface Product {
  id: string
  title: string
  description: string | null
  slug: string
  altText: string
  previewUrl: string
  price: string
  width: number
  height: number
  isFeatured: boolean
  collections: Collection[]
}

const api = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

async function list<T>(resource: string, signal: AbortSignal): Promise<T[]> {
  const response = await fetch(`${api}/${resource}`, { signal })
  if (!response.ok) throw new Error('Falha ao carregar o catálogo')
  const items = await response.json()
  if (!Array.isArray(items)) throw new Error('Resposta inválida do catálogo')
  return items
}

export async function loadCatalog(signal: AbortSignal) {
  const [products, collections] = await Promise.all([
    list<Product>('products', signal),
    list<Collection>('collections', signal),
  ])
  return { products, collections }
}

export async function loadProduct(slug: string, signal: AbortSignal): Promise<Product | null> {
  const response = await fetch(`${api}/products/${encodeURIComponent(slug)}`, { signal })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('Falha ao carregar a fotografia')

  const product = await response.json()
  if (product?.slug !== slug) throw new Error('Resposta inválida do catálogo')
  return product
}
