<template>
  <section v-if="current" class="hero" aria-label="Coleção em destaque">
    <div class="hero__copy">
      <p class="eyebrow hero__label">Coleção 01 &nbsp; / &nbsp; {{ collection.name }}</p>
      <h1 class="hero__title" v-if="collection.description === 'O sertão em flor'">
        O sertão <em>em flor</em>
      </h1>
      <h1 v-else class="hero__title">{{ collection.name }}</h1>
      <p class="hero__intro">
        Fotografias de Cassio Dourado pelas estradas de terra do interior da Bahia.
      </p>
      <a
        href="#galeria"
        class="button button--primary hero__action"
        @click="$emit('explore', collection.slug)"
      >
        Explorar coleção <span aria-hidden="true">⟶</span>
      </a>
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
      <button
        class="hero__photo"
        :aria-label="'Ampliar ' + current.title"
        @click="$emit('preview', current)"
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
        <span class="hero__circle" aria-hidden="true">↗</span>
      </button>
      <figcaption aria-live="polite">{{ current.title }}</figcaption>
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
import type { Collection, Product } from '@/services/catalog'

const props = defineProps<{ collection: Collection; photos: Product[] }>()
defineEmits<{ explore: [slug: string]; preview: [photo: Product] }>()
const index = ref(0)
const current = computed(() => props.photos[index.value])
const next = computed(() => props.photos[(index.value + 1) % props.photos.length])
const number = (value: number) => String(value).padStart(2, '0')

function move(step: number) {
  index.value = (index.value + step + props.photos.length) % props.photos.length
}
</script>

<style scoped lang="scss" src="@/assets/styles/components/home/collection-hero.scss"></style>
