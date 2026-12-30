<template>
  <DefaultLayout>
    <section class="checkout">
      <RouterLink class="link" to="/#galeria">← Voltar à galeria</RouterLink>
      <h1 class="heading heading--large">Resumo do pedido</h1>
      <p v-if="!cart.items.length" class="copy" role="status">Seu carrinho está vazio.</p>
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
        <CustomerForm />
      </template>
    </section>
  </DefaultLayout>
</template>

<script setup lang="ts">
import CustomerForm from '@/components/checkout/CustomerForm.vue'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import { useCartStore } from '@/stores/cart'
import { currency } from '@/utils/currency'

const cart = useCartStore()
</script>

<style scoped lang="scss" src="@/assets/styles/pages/checkout.scss"></style>
