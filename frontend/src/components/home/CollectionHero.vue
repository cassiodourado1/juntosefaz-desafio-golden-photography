<template>
  <section v-if="current" class="hero" aria-label="Coleção em destaque">
    <div class="hero__copy">
      <p class="eyebrow hero__label">Coleção &nbsp; / &nbsp; {{ collection.name }}</p>
      <h1 class="hero__title">
        {{ title.start }} <em v-if="title.accent">{{ title.accent }}</em>
      </h1>
      <p class="hero__intro">
        Fotografias de Cassio Dourado pelas estradas de terra do interior da Bahia.
      </p>
      <div v-if="photos.length > 1" class="hero__controls">
        <button aria-label="Foto anterior" class="hero__circle" @click="move(-1)">←</button>
        <button aria-label="Próxima foto" class="hero__circle" @click="move(1)">→</button>
        <span class="hero__counter">
          {{ number(index + 1) }}
          <progress
            :value="index + 1"
            :max="photos.length"
            aria-label="Posição na coleção"
          ></progress>
          {{ number(photos.length) }}
        </span>
      </div>
    </div>
    <figure class="hero__figure">
      <PhotoLink
        class="hero__photo"
        :photo="current"
        :collection="collection.slug"
        :aria-label="'Ver detalhes de ' + current.title"
      >
        <span class="hero__frame">
          <Transition name="photo-fade">
            <img
              :key="current.id"
              :src="current.previewUrl"
              :alt="current.altText"
              fetchpriority="high"
            />
          </Transition>
        </span>
      </PhotoLink>
      <button
        class="hero__circle hero__zoom"
        aria-haspopup="dialog"
        :aria-label="'Ampliar ' + current.title"
        @click="$emit('preview', current)"
      >
        ↗
      </button>
      <CartButton class="hero__buy" :product="current" hide-price />
      <figcaption aria-live="polite" aria-atomic="true">
        <PhotoLink class="link" :photo="current" :collection="collection.slug"
          ><em>{{ current.title }}</em></PhotoLink
        >
        <span>{{ currency.format(Number(current.price)) }}</span>
      </figcaption>
    </figure>
    <button v-if="next && photos.length > 1" class="hero__next" @click="move(1)">
      <span class="hero__frame">
        <Transition name="photo-fade">
          <img :key="next.id" :src="next.previewUrl" alt="" />
        </Transition>
      </span>
      <span class="hero__next-label">Próxima obra <b aria-hidden="true">→</b></span>
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { currency } from '@/utils/currency'
import PhotoLink from './PhotoLink.vue'
import CartButton from '@/components/CartButton.vue'
import type { Collection, Product } from '@/services/catalog'

const props = defineProps<{ collection: Collection; photos: Product[] }>()
defineEmits<{ preview: [photo: Product] }>()
const title = computed(() => {
  const description = props.collection.description?.trim()
  if (!description) return { start: props.collection.name, accent: '' }

  const words = description.split(/\s+/)
  const middle = Math.ceil(words.length / 2)
  return { start: words.slice(0, middle).join(' '), accent: words.slice(middle).join(' ') }
})

const index = ref(0)
const current = computed(() => props.photos[index.value])
const next = computed(() => props.photos[(index.value + 1) % props.photos.length])
const number = (value: number) => String(value).padStart(2, '0')

function move(step: number) {
  index.value = (index.value + step + props.photos.length) % props.photos.length
}
</script>

<style scoped lang="scss" src="@/assets/styles/components/home/collection-hero.scss"></style>
