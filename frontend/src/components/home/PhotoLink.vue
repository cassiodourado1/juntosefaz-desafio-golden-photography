<template>
  <RouterLink
    v-if="collection && photo.slug"
    :to="{ name: 'details', params: { collection, slug: photo.slug } }"
  >
    <slot />
  </RouterLink>
  <span v-else><slot /></span>
</template>

<script setup lang="ts">
import type { Product } from '@/services/catalog'

defineProps<{ photo: Product; collection?: string }>()
</script>
