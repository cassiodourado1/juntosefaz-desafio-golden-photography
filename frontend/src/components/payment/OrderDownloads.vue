<template>
  <section class="downloads">
    <h2 class="heading heading--small">Suas fotografias</h2>
    <p v-if="error" class="alert alert--error" role="alert">{{ error }}</p>
    <p v-if="loading" class="copy" role="status">Liberando downloads…</p>
    <button v-else-if="!files.length" class="button button--outline" type="button" @click="load">
      Tentar novamente
    </button>
    <ul v-else>
      <li v-for="file in files" :key="file.productId" class="downloads__item">
        <span class="copy">{{ file.title }}</span>
        <button
          type="button"
          class="button button--primary"
          :disabled="busy.has(file.productId)"
          @click="save(file)"
        >
          {{ busy.has(file.productId) ? 'Baixando…' : 'Baixar fotografia' }}
          <span class="downloads__title">{{ file.title }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import type { PaymentOrder } from '@/services/payments'
import { DownloadError, downloadPhoto, listDownloads, type Download } from '@/services/downloads'

const props = defineProps<{ order: PaymentOrder }>()
const controller = new AbortController()
const files = ref<Download[]>([])
const loading = ref(true)
const busy = ref(new Set<string>())
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    files.value = await listDownloads(props.order, controller.signal)
  } catch (cause) {
    error.value =
      cause instanceof DownloadError ? cause.message : 'Não foi possível carregar as fotografias.'
  } finally {
    loading.value = false
  }
}

async function save(file: Download) {
  if (busy.value.has(file.productId)) return
  busy.value.add(file.productId)
  error.value = ''
  try {
    await downloadPhoto(props.order, file, controller.signal)
  } catch (cause) {
    error.value =
      cause instanceof DownloadError ? cause.message : 'Não foi possível baixar a fotografia.'
  } finally {
    busy.value.delete(file.productId)
  }
}

onMounted(load)
onBeforeUnmount(() => controller.abort())
</script>

<style scoped lang="scss" src="@/assets/styles/components/payment/order-downloads.scss"></style>
