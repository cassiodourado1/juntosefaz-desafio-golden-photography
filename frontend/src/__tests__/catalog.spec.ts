import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadProduct } from '../services/catalog'

afterEach(() => vi.unstubAllGlobals())

describe('Consulta de fotografia', () => {
  const slug = 'branco-sobre-azul'
  const signal = new AbortController().signal

  it('consulta a fotografia pelo slug e mantém o preço retornado pela API', async () => {
    const photo = { slug, price: '79.90' }
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json(photo))
    vi.stubGlobal('fetch', request)

    await expect(loadProduct(slug, signal)).resolves.toEqual(photo)
    expect(request).toHaveBeenCalledWith(expect.stringMatching(/\/products\/branco-sobre-azul$/), {
      signal,
    })
  })

  it('retorna null quando a fotografia não existe ou está inativa', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }))
    await expect(loadProduct(slug, signal)).resolves.toBeNull()
  })

  it('diferencia falha da API de fotografia indisponível', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }))
    await expect(loadProduct(slug, signal)).rejects.toThrow('Falha ao carregar a fotografia')
  })

  it('rejeita uma fotografia diferente da solicitada', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ slug: 'palma-em-flor' }))
    await expect(loadProduct(slug, signal)).rejects.toThrow('Resposta inválida do catálogo')
  })
})
