<template>
  <DefaultLayout>
    <CollectionHero
      v-if="featured"
      :collection="featured"
      :photos="highlights"
      @preview="enlarge"
    />
    <section id="galeria" tabindex="-1" class="gallery" aria-labelledby="titulo-galeria">
      <div class="gallery__header">
        <component :is="featured ? 'h2' : 'h1'" id="titulo-galeria">Galeria</component>
        <span v-if="!loading && !failed" aria-live="polite"
          >{{ gallery.length }} {{ gallery.length === 1 ? 'fotografia' : 'fotografias' }}</span
        >
      </div>
      <p v-if="loading" role="status">Carregando fotografias…</p>
      <div v-else-if="failed" role="alert">
        Não foi possível carregar a galeria.
        <button class="button button--ghost" @click="refresh">Tentar novamente</button>
      </div>
      <template v-else>
        <div
          v-if="collections.length"
          class="gallery__filters"
          role="group"
          aria-label="Filtrar por coleção"
        >
          <button :aria-pressed="!selected" @click="selected = ''">Todas</button>
          <button
            v-for="collection in collections"
            :key="collection.id"
            :aria-pressed="selected === collection.slug"
            @click="selected = collection.slug"
          >
            {{ collection.name }}
          </button>
        </div>
        <p v-if="!gallery.length" role="status">Nenhuma fotografia disponível.</p>
        <ul :key="selected" class="gallery__grid fade-in">
          <li v-for="item in gallery" :key="item.id">
            <div class="gallery__frame">
              <PhotoLink
                class="gallery__photo"
                :photo="item"
                :collection="selected || item.collections[0]?.slug"
                :aria-label="'Ver detalhes de ' + item.title"
              >
                <img
                  :src="item.previewUrl"
                  :alt="item.altText"
                  loading="lazy"
                  :width="item.width"
                  :height="item.height"
                />
              </PhotoLink>
              <button
                class="gallery__zoom"
                aria-haspopup="dialog"
                :aria-label="'Ampliar ' + item.title"
                @click="enlarge(item)"
              >
                ↗
              </button>
            </div>
            <div class="gallery__caption">
              <h3>
                <PhotoLink
                  class="link"
                  :photo="item"
                  :collection="selected || item.collections[0]?.slug"
                  >{{ item.title }}</PhotoLink
                >
              </h3>
              <CartButton :product="item" />
            </div>
          </li>
        </ul>
      </template>
    </section>
    <dialog
      ref="preview"
      class="preview fade-in"
      aria-labelledby="foto-titulo"
      @close="photo = undefined"
    >
      <form method="dialog" class="preview__header">
        <h2 id="foto-titulo" class="heading heading--small">{{ photo?.title }}</h2>
        <button class="button button--ghost" autofocus>Fechar</button>
      </form>
      <img v-if="photo" :src="photo.previewUrl" :alt="photo.altText" />
      <CartButton v-if="photo" class="preview__buy" :product="photo" />
    </dialog>
  </DefaultLayout>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute } from 'vue-router'
import { useGalleryStore } from '@/stores/gallery'
import CartButton from '@/components/CartButton.vue'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import PhotoLink from '@/components/home/PhotoLink.vue'
import CollectionHero from '@/components/home/CollectionHero.vue'
import { loadCatalog, type Product, type Collection } from '@/services/catalog'

const products = ref<Product[]>([])
const collections = ref<Collection[]>([])
const { selected } = storeToRefs(useGalleryStore())
const route = useRoute()
const loading = ref(true)
const failed = ref(false)
const photo = ref<Product>()
const preview = ref<HTMLDialogElement>()
const controller = new AbortController()

const featured = computed(() => products.value.find((item) => item.isFeatured)?.collections[0])
function filterBy(slug: string) {
  return products.value.filter((item) =>
    item.collections.some((collection) => collection.slug === slug),
  )
}
const highlights = computed(() => (featured.value ? filterBy(featured.value.slug) : []))
const gallery = computed(() => (selected.value ? filterBy(selected.value) : products.value))

async function refresh() {
  loading.value = true
  failed.value = false
  try {
    const catalog = await loadCatalog(controller.signal)
    if (controller.signal.aborted) return
    products.value = catalog.products
    collections.value = catalog.collections
    if (!catalog.collections.some((item) => item.slug === selected.value)) selected.value = ''
  } catch {
    failed.value = !controller.signal.aborted
  } finally {
    loading.value = false
  }
}

async function enlarge(item: Product) {
  photo.value = item
  await nextTick()
  preview.value?.showModal()
}

onMounted(async () => {
  await refresh()
  await nextTick()
  if (!controller.signal.aborted && route.hash === '#galeria') {
    document.getElementById('galeria')?.scrollIntoView()
  }
})
onUnmounted(() => controller.abort())
</script>

<style scoped lang="scss" src="@/assets/styles/pages/home.scss"></style>
