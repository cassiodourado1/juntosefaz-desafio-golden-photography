import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/pages/Home.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash === '#galeria' || to.hash === '#inicio') return { el: to.hash }
    if (
      to.path !== from.path &&
      (to.name === 'details' ||
        to.name === 'checkout' ||
        to.name === 'payment' ||
        to.name === 'not-found' ||
        to.name === 'server-error')
    )
      return { top: 0 }
  },
  routes: [
    { path: '/', name: 'home', component: Home },
    {
      path: '/fotografias/:collection/:slug',
      name: 'details',
      meta: { title: 'Detalhes da fotografia' },
      component: () => import('@/pages/Details.vue'),
      props: true,
    },
    {
      path: '/checkout',
      name: 'checkout',
      meta: { title: 'Resumo do pedido' },
      component: () => import('@/pages/Checkout.vue'),
    },
    {
      path: '/pagamento/:orderId',
      name: 'payment',
      meta: { title: 'Pagamento via Pix' },
      component: () => import('@/pages/Payment.vue'),
      props: true,
    },
    {
      path: '/style-guide',
      name: 'style-guide',
      meta: { title: 'Guia de estilos' },
      component: () => import('@/pages/StyleGuide.vue'),
    },
    {
      path: '/erro',
      name: 'server-error',
      meta: { title: 'Erro 500' },
      component: () => import('@/pages/ErrorPage.vue'),
      props: { code: 500 },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      meta: { title: 'Página não encontrada' },
      component: () => import('@/pages/ErrorPage.vue'),
      props: { code: 404 },
    },
  ],
})

router.afterEach(async (to, from, failure) => {
  if (failure) return
  document.title = to.meta.title ? `${to.meta.title} | Golden Photography` : 'Golden Photography'

  if (!from.matched.length && !to.hash) return
  await nextTick()
  if (router.currentRoute.value !== to) return
  if (to.hash === '#galeria' && to.name === 'home') {
    document.getElementById('galeria')?.focus({ preventScroll: true })
  } else if (to.path !== from.path || to.hash === '#inicio') {
    document.querySelector('main')?.focus({ preventScroll: true })
  }
})

router.onError((_error, to) => {
  if (to.path !== '/erro') void router.push('/erro')
})

export default router
