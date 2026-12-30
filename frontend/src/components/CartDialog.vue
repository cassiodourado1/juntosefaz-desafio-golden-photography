<template>
  <dialog
    ref="dialog"
    class="cart fade-in"
    aria-labelledby="cart-title"
    @close="cart.isOpen = false"
  >
    <h2 id="cart-title" class="heading heading--large">Carrinho</h2>
    <p v-if="!cart.items.length" class="copy" role="status">Seu carrinho está vazio.</p>
    <ul v-else>
      <li v-for="item in cart.items" :key="item.id" class="cart__item">
        <img :src="item.previewUrl" alt="" />
        <div>
          <h3 class="heading heading--small">{{ item.title }}</h3>
          <span class="copy">{{ currency.format(Number(item.price)) }}</span>
        </div>
        <button class="link" :aria-label="'Remover ' + item.title" @click="cart.remove(item.id)">
          Remover
        </button>
      </li>
    </ul>
    <p v-if="cart.items.length" class="cart__total heading heading--small" aria-live="polite">
      Total <strong>{{ currency.format(cart.total) }}</strong>
    </p>
    <form method="dialog" class="cart__actions">
      <button
        v-if="cart.items.length && route.name !== 'checkout'"
        type="button"
        class="button button--primary"
        @click="checkout"
      >
        Finalizar compra
      </button>
      <button class="button button--outline" autofocus>Continuar explorando</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { currency } from '@/utils/currency'

const cart = useCartStore()
const dialog = ref<HTMLDialogElement>()
const route = useRoute()
const router = useRouter()

function checkout() {
  cart.isOpen = false
  dialog.value?.close()
  void router.push({ name: 'checkout' })
}

watchEffect(
  () => {
    if (cart.isOpen) dialog.value?.showModal()
  },
  { flush: 'post' },
)
</script>

<style scoped lang="scss" src="@/assets/styles/components/cart-dialog.scss"></style>
