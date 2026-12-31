<template>
  <DefaultLayout>
    <section class="error-page">
      <p class="eyebrow">Erro {{ code }}</p>
      <h1 class="heading heading--large">{{ title }}</h1>
      <p class="copy">{{ message }}</p>
      <p class="alert alert--error" role="alert">{{ alert }}</p>
      <div class="error-page__actions">
        <RouterLink class="button button--primary" to="/">Voltar ao início</RouterLink>
        <RouterLink class="button button--outline" to="/#galeria">Ver a galeria</RouterLink>
      </div>
    </section>
  </DefaultLayout>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

const props = defineProps<{ code: 404 | 500 }>()

const title = computed(() =>
  props.code === 404 ? 'Página não encontrada.' : 'Algo não saiu como esperado.',
)
const message = computed(() =>
  props.code === 404
    ? 'O endereço que você abriu não existe ou foi movido. A galeria continua por aqui, com a Caatinga em flor.'
    : 'Não foi possível concluir esta página agora. Tente novamente em instantes ou volte para a galeria.',
)
const alert = computed(() =>
  props.code === 404
    ? 'Confira o endereço ou escolha uma fotografia na galeria.'
    : 'Se o problema continuar, volte ao início e tente de novo.',
)
</script>

<style scoped lang="scss" src="@/assets/styles/pages/error.scss"></style>
