import { ref, watch, type Ref } from 'vue'
import {
  PixError,
  requestPix,
  savePaymentOrder,
  type Payment,
  type PaymentOrder,
} from '@/services/payments'

export function usePix(order: Ref<PaymentOrder | undefined>) {
  const payment = ref<Payment>()
  const error = ref('')
  const loading = ref(false)
  const attempt = ref(0)

  watch(
    [order, attempt],
    ([current], _, onCleanup) => {
      payment.value = undefined
      error.value = ''
      if (!current) return

      const pending = current
      const controller = new AbortController()
      let timer: number | undefined
      onCleanup(() => {
        controller.abort()
        window.clearTimeout(timer)
      })

      loading.value = true
      async function refresh() {
        try {
          const result = await requestPix(pending, controller.signal)
          if (controller.signal.aborted) return
          if (!pending.paymentId) {
            delete pending.resume
            pending.paymentId = result.id
            savePaymentOrder(pending)
          }
          payment.value = result
          if (result.status === 'PENDING') timer = window.setTimeout(refresh, 5000)
        } catch (cause) {
          if (controller.signal.aborted) return
          payment.value = undefined
          error.value =
            cause instanceof PixError
              ? cause.message
              : 'Não foi possível consultar o Pix. Verifique sua conexão.'
        } finally {
          if (!controller.signal.aborted) loading.value = false
        }
      }
      void refresh()
    },
    { immediate: true },
  )

  function retry() {
    if (loading.value || !order.value) return
    if (payment.value) {
      if (payment.value.status === 'APPROVED' || payment.value.status === 'PENDING') return
      delete order.value.paymentId
      savePaymentOrder(order.value)
    }
    attempt.value++
  }

  return { payment, error, loading, retry }
}
