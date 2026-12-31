import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '../App.vue'
import router from '../router'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const collection = { id: '1', name: 'Caatinga', slug: 'caatinga', description: 'O sertão em flor' }
const photo = {
  id: '1',
  title: 'Branco sobre azul',
  slug: 'branco-sobre-azul',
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
  it('leva o foco ao destino e atualiza o título na navegação interna', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    vi.stubGlobal('fetch', async () => Response.json([]))
    await router.push('/')
    const wrapper = mount(App, {
      attachTo: document.body,
      global: { plugins: [createPinia(), router] },
    })
    await flushPromises()
    expect(document.title).toBe('Golden Photography')
    await router.push('/#galeria')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('#galeria').element)
    await router.push('/checkout')
    await flushPromises()
    expect(document.title).toBe('Resumo do pedido | Golden Photography')
    expect(document.activeElement).toBe(wrapper.get('main').element)
    await router.push('/#inicio')
    await flushPromises()
    expect(document.title).toBe('Golden Photography')
    expect(document.activeElement).toBe(wrapper.get('main').element)
  })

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

  it('usa a coleção do destaque e respeita o filtro da galeria nos links de detalhes', async () => {
    const sky = { ...collection, id: '2', name: 'Céu do Sertão', slug: 'ceu-do-sertao' }
    const products = [
      { ...photo, collections: [collection, sky] },
      { ...photo, id: '2', slug: 'palma-em-flor', title: 'Palma em flor' },
      { ...photo, id: '3', collections: [] },
    ]
    vi.stubGlobal('fetch', async (url: string) =>
      Response.json(url.endsWith('/products') ? products : [collection, sky]),
    )
    const wrapper = await openHome()
    const path = '/fotografias/caatinga/branco-sobre-azul'
    expect(wrapper.get('a.hero__photo').attributes('href')).toBe(path)
    expect(wrapper.get('a.gallery__photo').attributes('href')).toBe(path)
    expect(wrapper.get('figcaption a').attributes('href')).toBe(path)
    expect(wrapper.get('.gallery h3 a').attributes('href')).toBe(path)
    expect(wrapper.findAll('.gallery h3 a')).toHaveLength(2)
    await wrapper.get('[aria-label="Próxima foto"]').trigger('click')
    expect(wrapper.get('a.hero__photo').attributes('href')).toBe(
      '/fotografias/caatinga/palma-em-flor',
    )
    expect(wrapper.get('figcaption a').attributes('href')).toBe(
      '/fotografias/caatinga/palma-em-flor',
    )
    await wrapper.get('.gallery__filters button:last-child').trigger('click')
    expect(wrapper.get('a.gallery__photo').attributes('href')).toBe(
      '/fotografias/ceu-do-sertao/branco-sobre-azul',
    )
    expect(wrapper.get('.gallery h3 a').attributes('href')).toBe(
      '/fotografias/ceu-do-sertao/branco-sobre-azul',
    )
  })

  it('restaura o filtro e indica a seção correta ao voltar dos detalhes', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const other = { ...photo, id: '2', collections: [], isFeatured: false }
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.endsWith('/collections')) return Response.json([collection])
      return Response.json(url.endsWith('/products') ? [photo, other] : photo)
    })
    const wrapper = await openHome()
    const active = 'nav a[aria-current="location"]'
    expect(wrapper.get(active).text()).toBe('Início')
    await wrapper.get('.gallery__filters button:last-child').trigger('click')
    await router.push(wrapper.get<HTMLAnchorElement>('a.gallery__photo').element.pathname)
    await flushPromises()
    expect(wrapper.find(active).exists()).toBe(false)
    await router.push('/' + wrapper.get<HTMLAnchorElement>('main a').element.hash)
    await flushPromises()
    expect(wrapper.get(active).text()).toBe('Galeria')
    expect(wrapper.get('.gallery__filters [aria-pressed="true"]').text()).toBe(collection.name)
    expect(wrapper.findAll('.gallery__grid li')).toHaveLength(1)
    await wrapper.get('.gallery__filters button:first-child').trigger('click')
    expect(wrapper.findAll('.gallery__grid li')).toHaveLength(2)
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

  it('mantém o foco e anuncia o novo total ao remover fotos do carrinho', async () => {
    const products = [
      photo,
      { ...photo, id: '2', title: 'Palma em flor' },
      { ...photo, id: '3', title: 'Lua' },
    ]
    vi.stubGlobal('fetch', async (url: string) =>
      Response.json(url.endsWith('/products') ? products : [collection]),
    )
    await router.push('/')
    const wrapper = mount(App, {
      attachTo: document.body,
      global: { plugins: [createPinia(), router] },
    })
    await flushPromises()
    const dialog = wrapper.get<HTMLDialogElement>('.cart')
    dialog.element.showModal = () => {
      dialog.element.open = true
    }
    for (const buy of wrapper.findAll('.gallery__caption button')) {
      await buy.trigger('click')
      await dialog.trigger('close')
    }
    await wrapper.get('.header__cart').trigger('click')
    const remove = async (title: string) => {
      const button = dialog.get<HTMLButtonElement>(`[aria-label="Remover ${title}"]`)
      button.element.focus()
      await button.trigger('click')
      await flushPromises()
    }
    await remove('Palma em flor')
    expect(document.activeElement).toBe(dialog.get('[aria-label="Remover Lua"]').element)
    expect(dialog.get('[role=status]').text()).toContain('Palma em flor')
    expect(dialog.get('[role=status]').text()).toContain('99,80')
    await remove('Lua')
    expect(document.activeElement).toBe(dialog.get('li button').element)
    await remove(photo.title)
    expect(document.activeElement).toBe(dialog.get('.button--outline').element)
    expect(dialog.get('[role=status]').text()).toContain('Seu carrinho está vazio.')
  })

  it('recalcula o total e leva as fotos selecionadas para o checkout', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const products = [photo, { ...photo, id: '2', title: 'Palma em flor', price: '59.90' }]
    vi.stubGlobal('fetch', async (url: string) =>
      Response.json(url.endsWith('/products') ? products : [collection]),
    )
    const wrapper = await openHome()
    const dialog = wrapper.get<HTMLDialogElement>('.cart')
    dialog.element.showModal = vi.fn<() => void>()
    dialog.element.close = vi.fn<() => void>()
    expect(dialog.find('.button--primary').exists()).toBe(false)
    for (const buy of wrapper.findAll('.gallery__caption button')) {
      await buy.trigger('click')
      await dialog.trigger('close')
    }
    await wrapper.get('.header__cart').trigger('click')
    expect(dialog.get('.cart__total').text()).toContain('109,80')
    await dialog.get('li button').trigger('click')
    expect(dialog.get('.cart__total').text()).toContain('59,90')
    await dialog.get('.button--primary').trigger('click')
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('checkout'))
    await flushPromises()
    expect(wrapper.get('main').text()).toContain('Palma em flor')
    expect(wrapper.find('main input[name="customerName"]').exists()).toBe(true)
    expect(wrapper.find('main input[name="customerEmail"]').exists()).toBe(true)
    expect(wrapper.get('.checkout__total').text()).toContain('59,90')
    expect(wrapper.find('.cart .button--primary').exists()).toBe(false)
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
