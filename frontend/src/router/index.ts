import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/pages/Home.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash === '#galeria' || to.hash === '#inicio') return { el: to.hash }
    if (to.name === 'details' && to.path !== from.path) return { top: 0 }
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
      path: '/style-guide',
      name: 'style-guide',
      component: () => import('@/pages/StyleGuide.vue'),
    },
  ],
})

export default router
