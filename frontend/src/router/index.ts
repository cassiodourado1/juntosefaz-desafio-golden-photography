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
      component: () => import('@/pages/Details.vue'),
      props: true,
    },
    {
      path: '/checkout',
      name: 'checkout',
      component: () => import('@/pages/Checkout.vue'),
    },
    {
      path: '/pagamento/:orderId',
      name: 'payment',
      component: () => import('@/pages/Payment.vue'),
      props: true,
    },
    {
      path: '/style-guide',
      name: 'style-guide',
      component: () => import('@/pages/StyleGuide.vue'),
    },
    {
      path: '/erro',
      name: 'server-error',
      component: () => import('@/pages/ErrorPage.vue'),
      props: { code: 500 },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/pages/ErrorPage.vue'),
      props: { code: 404 },
    },
  ],
})

router.onError((_error, to) => {
  if (to.path !== '/erro') void router.push('/erro')
})

export default router
