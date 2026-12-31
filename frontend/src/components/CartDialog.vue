<template>
  <dialog ref="dialog" class="cart fade-in" aria-labelledby="cart-title" @close="onClose">
    <h2 id="cart-title" class="heading heading--large" tabindex="-1" autofocus>Carrinho</h2>
    <p class="cart__announcement" role="status" aria-atomic="true">{{ announcement }}</p>
    <p v-if="!cart.items.length" class="copy">Seu carrinho está vazio.</p>
    <ul v-else>
      <li v-for="(item, index) in cart.items" :key="item.id" class="cart__item">
        <img :src="item.previewUrl" alt="" />
        <div>
          <h3 class="heading heading--small">{{ item.title }}</h3>
          <span class="copy">{{ currency.format(Number(item.price)) }}</span>
        </div>
        <button class="link" :aria-label="'Remover ' + item.title" @click="remove(index)">
          Remover
        </button>
      </li>
    </ul>
    <p v-if="cart.items.length" class="cart__total heading heading--small">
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
      <button ref="continueButton" class="button button--outline">Continuar explorando</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { nextTick, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { currency } from '@/utils/currency'

const cart = useCartStore()
const dialog = ref<HTMLDialogElement>()
const route = useRoute()
const router = useRouter()

const continueButton = ref<HTMLButtonElement>()
const announcement = ref('')

function onClose() {
  cart.isOpen = false
  announcement.value = ''
}

async function remove(index: number) {
  const item = cart.items[index]
  if (!item) return
  cart.remove(item.id)
  const summary = cart.items.length
    ? `Total: ${currency.format(cart.total)}.`
    : 'Seu carrinho está vazio.'
  announcement.value = `Fotografia removida: ${item.title}. ${summary}`

  await nextTick()
  const buttons = dialog.value?.querySelectorAll<HTMLButtonElement>('li button')
  const target = buttons?.[index] ?? buttons?.[index - 1] ?? continueButton.value
  target?.focus()
}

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
