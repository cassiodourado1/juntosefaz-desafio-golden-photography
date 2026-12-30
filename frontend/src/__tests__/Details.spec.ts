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

const photo = {
  id: '1',
  slug: 'caminho-de-flores',
  title: 'Caminho de flores',
  price: '59.90',
  width: 3024,
  height: 4032,
  previewUrl: '/foto.webp',
  altText: 'Árvore em flor',
  collections: [{ slug: 'caatinga', name: 'Caatinga' }],
}

async function openDetails(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  await router.push('/fotografias/caatinga/caminho-de-flores')
  const wrapper = mount(App, { global: { plugins: [router, createPinia()] } })
  await flushPromises()
  return wrapper
}

describe('Detalhes da fotografia', () => {
  it('exibe dados da API e valida a coleção quando a URL muda', async () => {
    const wrapper = await openDetails(Response.json(photo))
    expect(wrapper.get('main h1').text()).toBe(photo.title)
    expect(wrapper.get('article').text()).toContain('Caatinga')
    expect(wrapper.get('article').text()).toContain('59,90')
    expect(wrapper.get('article img').attributes('alt')).toBe(photo.altText)

    await router.push('/fotografias/outra/caminho-de-flores')
    await flushPromises()
    expect(wrapper.find('article').exists()).toBe(false)
    expect(wrapper.get('main h1').text()).toContain('não encontrada')
  })

  it('permite tentar novamente após uma falha da API', async () => {
    const wrapper = await openDetails(new Response(null, { status: 503 }))
    vi.stubGlobal('fetch', async () => Response.json(photo))
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.get('main h1').text()).toBe(photo.title)
  })
})
