<template>
  <header class="header">
    <a href="#inicio" class="header__brand" aria-label="Golden Photography">
      <svg viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r="24" />
        <path
          d="M3 32h46M5 36h42M8 40h36M14 44h24M15 32a11 11 0 0 1 22 0M26 5v12M15 8l5 10M7 16l10 6M4 25l9 2M37 8l-5 10M45 16l-10 6M48 25l-9 2"
        />
      </svg>
      <span>Golden<small>Photography</small></span>
    </a>
    <nav class="header__nav" aria-label="Principal">
      <a href="#inicio">Início</a>
      <a href="#galeria">Galeria</a>
      <button type="button" @click="$emit('open-about')">Sobre o fotógrafo</button>
    </nav>
    <span class="header__cart" aria-label="Carrinho vazio" role="img">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 3h3l3 13h11l3-9H6" />
        <circle cx="9" cy="20" r="1.3" />
        <circle cx="18" cy="20" r="1.3" />
      </svg>
      Carrinho <span>0</span>
    </span>
  </header>
</template>

<script setup lang="ts">
defineEmits<{ 'open-about': [] }>()
</script>

<style scoped lang="scss" src="@/assets/styles/components/header.scss"></style>
