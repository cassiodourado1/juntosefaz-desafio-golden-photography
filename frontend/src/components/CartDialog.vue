<template>
  <dialog
    ref="dialog"
    class="cart fade-in"
    aria-labelledby="cart-title"
    @close="cart.isOpen = false"
  >
    <h2 id="cart-title" class="heading heading--large">Carrinho</h2>
    <p v-if="!cart.items.length" role="status">Seu carrinho está vazio.</p>
    <ul v-else>
      <li v-for="item in cart.items" :key="item.id" class="cart__item">
        <img :src="item.previewUrl" alt="" />
        <div>
          <h3 class="heading">{{ item.title }}</h3>
          {{ currency.format(Number(item.price)) }}
        </div>
        <button class="link" :aria-label="'Remover ' + item.title" @click="cart.remove(item.id)">
          Remover
        </button>
      </li>
    </ul>
    <form method="dialog">
      <button class="button button--outline" autofocus>Continuar explorando</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { useCartStore } from '@/stores/cart'
import { currency } from '@/utils/currency'

const cart = useCartStore()
const dialog = ref<HTMLDialogElement>()
watchEffect(
  () => {
    if (cart.isOpen) dialog.value?.showModal()
  },
  { flush: 'post' },
)
</script>

<style scoped lang="scss" src="@/assets/styles/components/cart-dialog.scss"></style>
