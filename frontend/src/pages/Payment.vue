<template>
  <DefaultLayout>
    <section class="payment">
      <RouterLink class="link" to="/#galeria">← Voltar à galeria</RouterLink>
      <h1 class="heading heading--large">Pagamento via Pix</h1>
      <p v-if="!order" class="alert" role="alert">
        Pedido indisponível. Abra o pagamento na aba em que você confirmou o pedido.
      </p>
      <template v-else>
        <div class="payment__summary">
          <p class="heading heading--small">
            Total <strong>{{ currency.format(Number(order.total)) }}</strong>
          </p>
          <span v-if="pixCode" class="badge badge--pending" role="status"
            >Aguardando pagamento</span
          >
        </div>
        <p v-if="loading" class="copy" role="status">Gerando Pix…</p>
        <template v-else-if="error">
          <p class="alert alert--error" role="alert">{{ error }}</p>
          <button type="button" class="button button--outline" @click="loadPix">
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
            <p class="copy" aria-live="polite">{{ feedback }}</p>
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
import { createPix, getPaymentOrder, PixError } from '@/services/payments'
import { currency } from '@/utils/currency'

const props = defineProps<{ orderId: string }>()
const order = computed(() => getPaymentOrder(props.orderId))
const loading = ref(false)
const error = ref('')
const pixCode = ref('')
const code = ref<HTMLInputElement>()
const feedback = ref('')

async function loadPix() {
  const pending = order.value
  pixCode.value = ''
  error.value = ''
  feedback.value = ''
  if (!pending) return
  loading.value = true
  try {
    const payment = await createPix(pending)
    if (order.value === pending) pixCode.value = payment.pixCode
  } catch (cause) {
    if (order.value === pending)
      error.value =
        cause instanceof PixError
          ? cause.message
          : 'Não foi possível gerar o Pix. Verifique sua conexão.'
  } finally {
    if (order.value === pending) loading.value = false
  }
}

watch(order, loadPix, { immediate: true })

async function copyPix() {
  try {
    await navigator.clipboard.writeText(pixCode.value)
    feedback.value = 'Código Pix copiado.'
  } catch {
    code.value?.focus()
    code.value?.select()
    feedback.value = 'Copie o código selecionado manualmente.'
  }
}
</script>

<style scoped lang="scss" src="@/assets/styles/pages/payment.scss"></style>
