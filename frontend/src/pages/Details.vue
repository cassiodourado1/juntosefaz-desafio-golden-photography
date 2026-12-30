<template>
  <DefaultLayout>
    <section class="details">
      <RouterLink class="link" to="/#galeria">← Voltar à galeria</RouterLink>
      <p v-if="loading" role="status">Carregando fotografia…</p>
      <div v-else-if="failed" role="alert">
        Não foi possível carregar a fotografia.
        <button class="button button--ghost" @click="retry++">Tentar novamente</button>
      </div>
      <article v-else-if="photo && activeCollection" class="details__content fade-in">
        <img
          class="details__photo"
          :src="photo.previewUrl"
          :alt="photo.altText"
          :width="photo.width"
          :height="photo.height"
        />
        <div class="details__info">
          <p class="eyebrow">Coleção / {{ activeCollection.name }}</p>
          <h1 class="details__title">{{ photo.title }}</h1>
          <p v-if="photo.description" class="copy">{{ photo.description }}</p>
          <p class="details__resolution">
            Fotografia digital · {{ photo.width }} × {{ photo.height }} px
          </p>
          <p class="details__price">{{ currency.format(Number(photo.price)) }}</p>
          <CartButton :product="photo" hide-price />
        </div>
      </article>
      <h1 v-else class="heading heading--large">Fotografia não encontrada nesta coleção.</h1>
    </section>
  </DefaultLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import CartButton from '@/components/CartButton.vue'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import { loadProduct, type Product } from '@/services/catalog'
import { currency } from '@/utils/currency'

const props = defineProps<{ collection: string; slug: string }>()
const photo = ref<Product | null>(null)
const activeCollection = computed(() =>
  photo.value?.collections.find((item) => item.slug === props.collection),
)
const loading = ref(true)
const failed = ref(false)
const retry = ref(0)

watch(
  [() => props.slug, retry],
  async ([slug], _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    failed.value = false
    try {
      const product = await loadProduct(slug, controller.signal)
      if (!controller.signal.aborted) photo.value = product
    } catch {
      if (!controller.signal.aborted) failed.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  },
  { immediate: true },
)
</script>

<style scoped lang="scss" src="@/assets/styles/pages/details.scss"></style>
