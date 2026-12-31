<template>
  <DefaultLayout>
    <section class="payment">
      <RouterLink class="link" to="/#galeria">← Voltar à galeria</RouterLink>
      <h1 class="heading heading--large">Pagamento via Pix</h1>
      <p v-if="!order" class="alert alert--error" role="alert">
        Pedido indisponível. Abra o pagamento na aba em que você confirmou o pedido.
      </p>
      <template v-else>
        <div class="payment__summary">
          <p class="heading heading--small">
            Total <strong>{{ currency.format(Number(order.total)) }}</strong>
          </p>
          <span v-if="state" class="badge" :class="state.badge">{{ state.label }}</span>
        </div>
        <p v-if="loading" class="copy" role="status">Consultando Pix…</p>
        <p v-else-if="state" class="alert" :class="state.alert" role="status">
          {{ state.message }}
        </p>
        <template v-if="payment && payment.status !== 'PENDING'">
          <div v-if="payment.status === 'APPROVED'" class="payment__downloads">
            <h2 class="heading heading--small">Suas fotografias</h2>
            <p v-if="downloadError" class="alert alert--error" role="alert">{{ downloadError }}</p>
            <p v-else-if="!downloads" class="copy" role="status">Liberando downloads…</p>
            <ul v-else>
              <li v-for="download in downloads" :key="download.productId" class="payment__download">
                <span class="copy">{{ download.title }}</span>
                <button
                  type="button"
                  class="button button--primary"
                  @click="savePhoto(download)"
                >
                  Baixar fotografia
                </button>
              </li>
            </ul>
          </div>
          <button
            v-if="payment.status !== 'APPROVED'"
            type="button"
            class="button button--primary"
            @click="retry"
          >
            Gerar novo Pix
          </button>
        </template>
        <template v-else-if="error">
          <p class="alert alert--error" role="alert">{{ error }}</p>
          <button type="button" class="button button--outline" @click="retry">
            Tentar novamente
          </button>
        </template>
        <div v-else-if="pixCode" class="payment__pix">
          <QrcodeSvg
            class="payment__qr"
            role="img"
            aria-label="QR Code do Pix"
            :value="pixCode"
            :size="224"
            :margin="4"
            level="M"
          />
          <div class="payment__actions">
            <p class="eyebrow">Ambiente de testes</p>
            <p class="copy">Este Pix é uma simulação. Nenhum valor será cobrado.</p>
            <label class="field">
              <span class="field__label">Pix copia e cola</span>
              <input
                ref="code"
                class="field__input"
                readonly
                :value="pixCode"
                @focus="code?.select()"
              />
            </label>
            <button type="button" class="button button--primary" @click="copyPix">
              Copiar código Pix
            </button>
            <p
              v-if="feedback"
              class="alert"
              :class="{ 'alert--success': copied }"
              aria-live="polite"
            >
              {{ feedback }}
            </p>
          </div>
        </div>
        <h2 class="heading heading--small">Resumo do pedido</h2>
        <ul>
          <li v-for="photo in order.photos" :key="photo.previewUrl" class="payment__photo">
            <img :src="photo.previewUrl" alt="" />
            <span class="copy">{{ photo.title }}</span>
          </li>
        </ul>
      </template>
    </section>
  </DefaultLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { QrcodeSvg } from 'qrcode.vue'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import { getPaymentOrder } from '@/services/payments'
import { downloadPhoto, listDownloads, type Download } from '@/services/downloads'
import { usePix } from '@/composables/usePix'
import { currency } from '@/utils/currency'

const props = defineProps<{ orderId: string }>()
const order = computed(() => getPaymentOrder(props.orderId))
const { payment, error, loading, retry } = usePix(order)
const states = {
  PENDING: {
    label: 'Pendente',
    badge: 'badge--pending',
    alert: '',
    message: 'Aguardando pagamento via Pix.',
  },
  APPROVED: {
    label: 'Aprovado',
    badge: 'badge--success',
    alert: 'alert--success',
    message: 'Pagamento confirmado.',
  },
  DECLINED: {
    label: 'Recusado',
    badge: 'badge--error',
    alert: 'alert--error',
    message: 'Pagamento recusado. Você pode gerar outro Pix para este pedido.',
  },
  CANCELED: { label: 'Cancelado', badge: '', alert: '', message: 'Pagamento cancelado.' },
  EXPIRED: { label: 'Expirado', badge: '', alert: '', message: 'O código Pix expirou.' },
  FAILED: {
    label: 'Falha',
    badge: 'badge--error',
    alert: 'alert--error',
    message: 'Não foi possível concluir o pagamento.',
  },
}
const state = computed(() => payment.value && states[payment.value.status])
const copied = ref(false)
const pixCode = computed(() => payment.value?.pixCode ?? '')
const code = ref<HTMLInputElement>()
const feedback = ref('')
const downloads = ref<Download[]>()
const downloadError = ref('')
watch(
  () => payment.value?.status,
  async (status, _previous, onCleanup) => {
    if (status !== 'APPROVED' || !order.value || downloads.value) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    try {
      downloads.value = await listDownloads(order.value, controller.signal)
    } catch (error) {
      if (!controller.signal.aborted)
        downloadError.value =
          error instanceof Error ? error.message : 'Não foi possível liberar os downloads agora.'
    }
  },
)

async function savePhoto(download: Download) {
  if (!order.value) return
  downloadError.value = ''
  try {
    await downloadPhoto(order.value, download)
  } catch (error) {
    downloadError.value =
      error instanceof Error ? error.message : 'Não foi possível baixar a fotografia agora.'
  }
}
watch(pixCode, () => {
  feedback.value = ''
})

async function copyPix() {
  try {
    await navigator.clipboard.writeText(pixCode.value)
    copied.value = true
    feedback.value = 'Código Pix copiado.'
  } catch {
    copied.value = false
    code.value?.focus()
    code.value?.select()
    feedback.value = 'Copie o código selecionado manualmente.'
  }
}
</script>

<style scoped lang="scss" src="@/assets/styles/pages/payment.scss"></style>
