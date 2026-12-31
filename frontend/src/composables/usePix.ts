import { ref, watch, type Ref } from 'vue'
import {
  PixError,
  requestPix,
  savePaymentOrder,
  simulateApproval,
  type Payment,
  type PaymentOrder,
} from '@/services/payments'

export function usePix(order: Ref<PaymentOrder | undefined>) {
  const payment = ref<Payment>()
  const error = ref('')
  const loading = ref(false)
  const attempt = ref(0)
  const simulating = ref(false)
  const simulationError = ref('')
  let runSimulation: (() => void) | undefined

  watch(
    [order, attempt],
    ([current], _, onCleanup) => {
      payment.value = undefined
      error.value = ''
      simulationError.value = ''
      simulating.value = false
      if (!current) return

      const pending = current
      let controller: AbortController | undefined
      let timer: number | undefined
      onCleanup(() => {
        runSimulation = undefined
        controller?.abort()
        window.clearTimeout(timer)
      })

      loading.value = true
      runSimulation = () => {
        if (!simulating.value && payment.value?.canSimulate && payment.value.status === 'PENDING')
          void refresh(true)
      }

      async function refresh(simulate = false) {
        window.clearTimeout(timer)
        controller?.abort()
        controller = new AbortController()
        const { signal } = controller
        if (simulate) {
          simulating.value = true
          simulationError.value = ''
        }
        try {
          const result = simulate
            ? await simulateApproval(pending, signal)
            : await requestPix(pending, signal)
          if (signal.aborted) return
          if (!pending.paymentId) {
            delete pending.resume
            pending.paymentId = result.id
            savePaymentOrder(pending)
          }
          payment.value = result
          if (result.status === 'PENDING') timer = window.setTimeout(refresh, 5000)
        } catch (cause) {
          if (signal.aborted) return
          if (simulate) {
            simulationError.value = 'Não foi possível confirmar o pagamento. Tente novamente.'
            timer = window.setTimeout(refresh, 5000)
            return
          }
          payment.value = undefined
          error.value =
            cause instanceof PixError
              ? cause.message
              : 'Não foi possível consultar o Pix. Verifique sua conexão.'
        } finally {
          if (!signal.aborted) {
            loading.value = false
            simulating.value = false
          }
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

  return {
    payment,
    error,
    loading,
    retry,
    simulating,
    simulationError,
    simulate: () => runSimulation?.(),
  }
}
