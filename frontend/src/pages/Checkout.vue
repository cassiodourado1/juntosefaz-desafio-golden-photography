<template>
  <DefaultLayout>
    <section class="checkout">
      <RouterLink class="link" to="/#galeria">← Voltar à galeria</RouterLink>
      <h1 class="heading heading--large">Resumo do pedido</h1>
      <template v-if="order">
        <p class="alert alert--success" role="status">Pedido criado. Aguardando pagamento.</p>
        <p class="checkout__total heading heading--small">
          Total <strong>{{ currency.format(Number(order.total)) }}</strong>
        </p>
      </template>
      <p v-else-if="!cart.items.length" class="copy" role="status">Seu carrinho está vazio.</p>
      <template v-else>
        <ul>
          <li v-for="item in cart.items" :key="item.id" class="checkout__item">
            <img :src="item.previewUrl" alt="" />
            <h2 class="heading heading--small">{{ item.title }}</h2>
            <span class="copy">{{ currency.format(Number(item.price)) }}</span>
          </li>
        </ul>
        <p class="checkout__total heading heading--small">
          Total <strong>{{ currency.format(cart.total) }}</strong>
        </p>
        <CustomerForm :busy="busy" @confirm="confirmOrder">
          <p v-if="error" class="alert alert--error" role="alert">{{ error }}</p>
          <button class="button button--primary" type="submit" :disabled="busy">
            {{ busy ? 'Processando…' : 'Confirmar pedido' }}
          </button>
        </CustomerForm>
      </template>
    </section>
  </DefaultLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { createOrder, OrderError, type Customer, type PendingOrder } from '@/services/orders'
import CustomerForm from '@/components/checkout/CustomerForm.vue'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import { useCartStore } from '@/stores/cart'
import { currency } from '@/utils/currency'

const cart = useCartStore()
const order = ref<PendingOrder>()
const busy = ref(false)
const error = ref('')

async function confirmOrder(customer: Customer) {
  if (busy.value || order.value || !cart.items.length) return

  const ids = cart.items.map((item) => item.id)
  busy.value = true
  error.value = ''
  try {
    order.value = await createOrder(customer, ids)
    ids.forEach(cart.remove)
  } catch (cause) {
    error.value =
      cause instanceof OrderError
        ? cause.message
        : 'Não foi possível confirmar o pedido. Verifique sua conexão.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped lang="scss" src="@/assets/styles/pages/checkout.scss"></style>
