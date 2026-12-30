import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Product } from '@/services/catalog'

export const useCartStore = defineStore('cart', () => {
  const items = ref<Product[]>([])
  const isOpen = ref(false)

  function has(id: string) {
    return items.value.some((item) => item.id === id)
  }

  function add(product: Product) {
    if (!has(product.id)) items.value.push(product)
    isOpen.value = true
  }

  function remove(id: string) {
    items.value = items.value.filter((item) => item.id !== id)
  }

  return { items, isOpen, has, add, remove }
})
