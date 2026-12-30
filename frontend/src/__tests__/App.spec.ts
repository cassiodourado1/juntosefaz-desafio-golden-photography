import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '../App.vue'
import router from '../router'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

const collection = { id: '1', name: 'Caatinga', slug: 'caatinga', description: 'O sertão em flor' }
const photo = {
  id: '1',
  title: 'Branco sobre azul',
  isFeatured: true,
  price: '49.90',
  collections: [collection],
  previewUrl: '/foto.webp',
  altText: 'Árvore florida',
}

async function openHome() {
  await router.push('/')
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  return wrapper
}

describe('Home', () => {
  it('abre a mesma apresentação do fotógrafo pelo cabeçalho e pelo rodapé', async () => {
    vi.stubGlobal('fetch', async () => Response.json([]))
    const wrapper = await openHome()
    const dialog = wrapper.get<HTMLDialogElement>('dialog[aria-labelledby="autor"]')
    const showModal = vi.fn<() => void>()
    dialog.element.showModal = showModal

    await wrapper.get('header nav button').trigger('click')
    expect(showModal).toHaveBeenCalledTimes(1)
    await wrapper.get('footer button').trigger('click')
    expect(showModal).toHaveBeenCalledTimes(2)
  })

  it('mostra a coleção em destaque, navega pelas fotos e filtra sem consultar a API novamente', async () => {
    const products = [
      photo,
      { ...photo, id: '2', title: 'Palma em flor', price: '59.90', isFeatured: false },
      { ...photo, id: '3', title: 'Lua entre galhos', isFeatured: false, collections: [] },
    ]
    const request = vi.fn<(url: string) => Promise<Response>>(async (url) =>
      Response.json(url.endsWith('/products') ? products : [collection]),
    )
    vi.stubGlobal('fetch', request)
    const wrapper = await openHome()
    expect(wrapper.get('main h1').text()).toBe('O sertão em flor')
    expect(wrapper.get('figcaption em').text()).toBe(photo.title)
    await wrapper.get('[aria-label="Foto anterior"]').trigger('click')
    expect(wrapper.get('figcaption em').text()).toBe('Palma em flor')
    expect(wrapper.get('figcaption span').text()).toContain('59,90')
    expect(wrapper.get('figure .hero__buy').text()).toBe('Adicionar ao carrinho')
    expect(wrapper.get('figure .hero__buy').attributes('aria-label')).toContain('Palma em flor')
    await wrapper.get('[aria-label="Próxima foto"]').trigger('click')
    expect(wrapper.get('figcaption em').text()).toBe(photo.title)
    expect(wrapper.find('.hero a[href="#galeria"]').exists()).toBe(false)
    await wrapper.get('.gallery__filters [aria-pressed="false"]').trigger('click')
    expect(wrapper.findAll('li')).toHaveLength(2)
    await wrapper.get('[aria-pressed="false"]').trigger('click')
    expect(wrapper.findAll('li')).toHaveLength(3)
    expect(request).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['Entre luz e sombra', 'Entre luz e sombra'],
    [null, 'Céu do Sertão'],
  ])('usa os dados da coleção no destaque com descrição %s', async (description, title) => {
    const featured = { ...collection, name: 'Céu do Sertão', slug: 'ceu-do-sertao', description }
    vi.stubGlobal('fetch', async (url: string) =>
      Response.json(
        url.endsWith('/products') ? [{ ...photo, collections: [featured] }] : [featured],
      ),
    )
    const wrapper = await openHome()
    expect(wrapper.get('main h1').text()).toBe(title)
    expect(wrapper.get('.hero__label').text()).toContain(featured.name)
  })

  it('sincroniza destaque, galeria e carrinho sem duplicar uma fotografia', async () => {
    vi.stubGlobal('fetch', async (url: string) =>
      Response.json(url.endsWith('/products') ? [photo] : [collection]),
    )
    const wrapper = await openHome()
    const dialog = wrapper.get<HTMLDialogElement>('.cart')
    const showModal = vi.fn<() => void>()
    dialog.element.showModal = showModal
    const count = wrapper.get('.header__cart span')
    expect(count.text()).toBe('0')
    await wrapper.get('.hero__buy').trigger('click')
    expect(showModal).toHaveBeenCalledTimes(1)
    expect(count.text()).toBe('1')
    expect(dialog.text()).toContain(photo.title)
    await dialog.trigger('close')
    const buy = wrapper.get('.gallery__caption button')
    expect(buy.text()).toContain('Ver carrinho')
    await buy.trigger('click')
    expect(showModal).toHaveBeenCalledTimes(2)
    expect(dialog.findAll('li')).toHaveLength(1)
    await dialog.get('li button').trigger('click')
    expect(count.text()).toBe('0')
    expect(buy.text()).toContain('Adicionar ao carrinho')
    await dialog.trigger('close')
    await wrapper.get('.header__cart').trigger('click')
    expect(showModal).toHaveBeenCalledTimes(3)
    expect(dialog.text()).toContain('Seu carrinho está vazio.')
  })

  it('permite tentar novamente após falha e informa quando o catálogo está vazio', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn(async () => Response.json([]))
        .mockResolvedValueOnce(new Response(null, { status: 503 })),
    )
    const wrapper = await openHome()
    expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toBe('Nenhuma fotografia disponível.')
  })
})
