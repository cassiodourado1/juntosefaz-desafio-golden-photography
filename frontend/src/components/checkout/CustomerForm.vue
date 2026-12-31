<template>
  <form class="customer-form" aria-labelledby="customer-title" novalidate @submit.prevent="submit">
    <h2 id="customer-title" class="heading heading--small">Seus dados</h2>
    <p class="copy">Os dois campos são obrigatórios.</p>
    <div class="field">
      <label class="field__label" for="customer-name">Nome</label>
      <input
        id="customer-name"
        ref="nameInput"
        class="field__input"
        name="customerName"
        autocomplete="name"
        :disabled="busy"
        required
        :aria-invalid="Boolean(nameError)"
        :aria-describedby="nameError ? 'name-error' : undefined"
        @blur="validateName"
        @input="nameError && validateName()"
      />
      <span v-if="nameError" id="name-error" class="field__error" role="alert">{{
        nameError
      }}</span>
    </div>
    <div class="field">
      <label class="field__label" for="customer-email">E-mail</label>
      <input
        id="customer-email"
        ref="emailInput"
        class="field__input"
        type="email"
        placeholder="nome@exemplo.com"
        name="customerEmail"
        autocomplete="email"
        autocapitalize="none"
        :spellcheck="false"
        :disabled="busy"
        required
        pattern=".+@.+[.].+"
        :aria-invalid="Boolean(emailError)"
        :aria-describedby="emailError ? 'email-error' : undefined"
        @blur="validateEmail"
        @input="emailError && validateEmail()"
      />
      <span v-if="emailError" id="email-error" class="field__error" role="alert">{{
        emailError
      }}</span>
    </div>
    <slot />
  </form>
</template>

<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

import type { Customer } from '@/services/orders'

const props = defineProps<{ busy?: boolean }>()
const emit = defineEmits<{
  confirm: [customer: Customer]
}>()

const nameInput = useTemplateRef<HTMLInputElement>('nameInput')
const emailInput = useTemplateRef<HTMLInputElement>('emailInput')
const nameError = ref('')
const emailError = ref('')

function validateName() {
  nameError.value = nameInput.value?.value.trim() ? '' : 'Informe seu nome.'
}

function validateEmail() {
  const email = emailInput.value
  if (!email?.value.trim()) {
    emailError.value = 'Informe seu e-mail.'
    return
  }
  emailError.value = email.validity.valid ? '' : 'Use um e-mail válido, como nome@exemplo.com.'
}

async function submit() {
  if (props.busy) return
  const name = nameInput.value
  const email = emailInput.value
  if (!name || !email) return

  validateName()
  validateEmail()
  if (nameError.value || emailError.value) {
    const invalid = nameError.value ? name : email
    await nextTick()
    invalid.focus()
    return
  }

  emit('confirm', { customerName: name.value.trim(), customerEmail: email.value.trim() })
}
</script>

<style scoped lang="scss" src="@/assets/styles/components/checkout/customer-form.scss"></style>
