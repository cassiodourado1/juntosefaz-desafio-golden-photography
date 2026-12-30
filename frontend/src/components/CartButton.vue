<template>
  <button
    type="button"
    class="button button--primary"
    aria-haspopup="dialog"
    :aria-label="label + ' — ' + product.title + ' — ' + price"
    @click="cart.add(product)"
  >
    {{ label }}<template v-if="!hidePrice"> · {{ price }}</template>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from '@/services/catalog'
import { useCartStore } from '@/stores/cart'
import { currency } from '@/utils/currency'

const props = defineProps<{ product: Product; hidePrice?: boolean }>()
const cart = useCartStore()
const label = computed(() =>
  cart.has(props.product.id) ? 'Ver carrinho' : 'Adicionar ao carrinho',
)
const price = computed(() => currency.format(Number(props.product.price)))
</script>
