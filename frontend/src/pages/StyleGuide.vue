<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

const sections = ['Cores', 'Tipografia', 'Espaçamento', 'Ações', 'Formulários', 'Feedback']
const colors = [
  'ink',
  'gold',
  'gold-hover',
  'gold-logo',
  'gold-accent',
  'paper',
  'body',
  'muted',
  'divider',
  'control-border',
  'badge',
  'backdrop',
]
const values = ref<Record<string, string>>({})
const message = ref('')
const selected = ref(false)
const email = ref('')
const accepted = ref(false)
const emailError = ref('')

function validateEmail(event: Event) {
  const input = event.target as HTMLInputElement
  if (event.type === 'input' && !emailError.value) return
  emailError.value = input.validity.valid ? '' : 'Informe um e-mail válido.'
}

function resetExamples() {
  selected.value = false
  accepted.value = false
  email.value = ''
  emailError.value = ''
  message.value = ''
}

onMounted(() => {
  const theme = getComputedStyle(document.documentElement)
  for (const name of colors) {
    values.value[name] = theme.getPropertyValue('--color-' + name).trim()
  }
})

async function copyColor(name: string) {
  const value = values.value[name]
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
    message.value = name + ' · ' + value + ' copiado.'
  } catch {
    message.value = 'Copie manualmente o valor de ' + name + ' · ' + value
  }
}
</script>

<template>
  <div class="guide">
    <header class="guide__bar">
      <RouterLink class="guide__brand" to="/">Golden <em>Photography</em></RouterLink>
      <span class="eyebrow">Guia visual</span>
    </header>
    <div class="guide__layout">
      <nav class="guide__nav" aria-label="Seções do guia">
        <a
          v-for="(section, index) in sections"
          :key="section"
          class="guide__link"
          :href="'#section-' + index"
        >
          <span class="guide__number">0{{ index + 1 }}</span
          >{{ section }}
        </a>
      </nav>
      <main class="guide__main">
        <h1 class="display">Guia de <em class="guide__accent">estilos</em></h1>
        <section id="section-0" class="guide__section">
          <h2 class="heading heading--large">Cores</h2>
          <p class="guide__hint" role="status">
            {{ message || 'Selecione uma cor para copiar seu código hexadecimal.' }}
          </p>
          <div class="guide__palette">
            <button
              v-for="name in colors"
              :key="name"
              type="button"
              class="swatch"
              :aria-label="'Copiar ' + name + ' ' + values[name]"
              @click="copyColor(name)"
            >
              <span
                class="swatch__sample"
                :style="{ backgroundColor: 'var(--color-' + name + ')' }"
              ></span>
              <strong class="swatch__name">{{ name }}</strong>
              <code class="swatch__value">{{ values[name] }}</code>
            </button>
          </div>
        </section>
        <section id="section-1" class="guide__section">
          <h2 class="heading heading--large">Tipografia</h2>
          <div class="guide__specimen">
            <p class="eyebrow">Coleção 01 / Caatinga</p>
            <p class="display">O sertão <em class="guide__accent">em flor</em></p>
            <p class="heading heading--small">Caminho de flores</p>
            <p class="copy">
              Fotografias de Cassio Dourado pelas estradas de terra do interior da Bahia.
            </p>
          </div>
        </section>
        <section id="section-2" class="guide__section">
          <h2 class="heading heading--large">Espaçamento</h2>
          <div class="guide__row">
            <div v-for="step in [1, 2, 3, 4, 6, 8, 12, 16]" :key="step" class="guide__space">
              <span
                class="guide__measure"
                :style="{ width: 'calc(var(--spacing) * ' + step + ')' }"
              ></span>
              <code>{{ step }} ×</code>
            </div>
          </div>
          <p class="guide__hint">Cada unidade corresponde a 0,25 rem.</p>
        </section>
        <section id="section-3" class="guide__section">
          <h2 class="heading heading--large">Ações</h2>
          <div class="guide__row">
            <button type="button" class="button button--primary" @click="selected = !selected">
              {{ selected ? 'Remover do carrinho' : 'Adicionar ao carrinho' }}
            </button>
            <button type="button" class="button button--outline" @click="selected = false">
              Limpar seleção
            </button>
            <button type="button" class="button button--ghost" @click="resetExamples">
              Reiniciar exemplos
            </button>
            <button type="button" class="button button--primary" disabled>Processando…</button>
            <RouterLink class="link" to="/">Voltar ao início</RouterLink>
          </div>
          <p class="guide__hint" role="status">
            Carrinho de demonstração · {{ selected ? '1 fotografia' : 'vazio' }}
          </p>
        </section>
        <section id="section-4" class="guide__section">
          <h2 class="heading heading--large">Formulários</h2>
          <div class="guide__fields">
            <div class="field">
              <label for="email" class="field__label">E-mail</label>
              <input
                id="email"
                v-model="email"
                class="field__input"
                type="email"
                required
                placeholder="nome@exemplo.com"
                :aria-invalid="Boolean(emailError)"
                :aria-describedby="emailError ? 'email-error' : undefined"
                @blur="validateEmail"
                @input="validateEmail"
              />
              <span v-if="emailError" id="email-error" class="field__error" role="alert">{{
                emailError
              }}</span>
            </div>
            <label class="field"
              ><span class="field__label">Forma de pagamento</span
              ><input class="field__input" disabled value="Pix"
            /></label>
          </div>
          <label class="checkbox"
            ><input v-model="accepted" class="checkbox__input" type="checkbox" />Li os termos de uso
            da fotografia.</label
          >
        </section>
        <section id="section-5" class="guide__section">
          <h2 class="heading heading--large">Feedback</h2>
          <div class="guide__row">
            <span class="badge badge--pending">Pendente</span>
            <span class="badge badge--success">Aprovado</span>
            <span class="badge badge--error">Recusado</span>
            <span class="badge">Cancelado</span>
          </div>
          <p class="alert">Aguardando confirmação do Pix.</p>
          <p class="alert alert--success">
            Pagamento confirmado. Sua fotografia está disponível para download.
          </p>
          <p class="alert alert--error">
            Falha ao consultar o pagamento. Tente atualizar o status.
          </p>
        </section>
      </main>
    </div>
  </div>
</template>

<style scoped>
@reference '../assets/styles/main.css';

.guide {
  @apply mx-auto w-[88%] max-w-[1500px] pb-16;
}
.guide__bar {
  @apply flex flex-wrap items-center justify-between gap-3 border-b border-divider py-7;
}
.guide__brand {
  @apply font-heading text-2xl tracking-tight;
}
.guide__brand em,
.guide__accent {
  @apply text-gold;
}
.guide__layout {
  @apply grid gap-9 pt-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12 lg:pt-16;
}
.guide__nav {
  @apply flex flex-wrap gap-x-5 gap-y-1 self-start lg:sticky lg:top-8 lg:grid;
}
.guide__link {
  @apply flex min-h-10 items-center gap-3 hover:text-gold lg:border-b lg:border-divider lg:py-4;
}
.guide__number {
  @apply text-xs text-gold;
}
.guide__main {
  @apply min-w-0;
}
.guide__section {
  @apply mt-10 grid scroll-mt-6 gap-5 border-t border-divider pt-7 md:mt-14;
}
.guide__hint {
  @apply leading-relaxed text-muted;
}
.guide__palette {
  @apply grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4;
}
.swatch {
  @apply grid cursor-pointer gap-1 text-left hover:text-gold;
}
.swatch__sample {
  @apply mb-2 block aspect-[1.8] w-full border border-black/10;
}
.swatch__name {
  @apply font-medium;
}
.swatch__value {
  @apply text-xs text-muted;
}
.guide__specimen {
  @apply grid gap-5 bg-white p-6 md:p-10;
}
.guide__row {
  @apply flex flex-wrap items-center gap-4;
}
.guide__space {
  @apply grid justify-items-center gap-2 text-xs;
}
.guide__measure {
  @apply block h-8 bg-gold-accent;
}
.guide__fields {
  @apply grid items-start gap-5 md:grid-cols-2;
}
</style>
