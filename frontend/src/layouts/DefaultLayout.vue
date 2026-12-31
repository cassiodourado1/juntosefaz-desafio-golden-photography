<template>
  <div id="inicio" class="layout">
    <a class="layout__skip" href="#conteudo">Pular para o conteúdo</a>
    <Header @open-about="about?.showModal()" />
    <main id="conteudo" tabindex="-1"><slot /></main>
    <CartDialog />
    <Footer @open-about="about?.showModal()" />
    <dialog ref="about" class="layout__about" aria-labelledby="autor">
      <h2 id="autor" class="heading heading--large" tabindex="-1" autofocus>Cassio Dourado</h2>
      <p class="copy">
        Sou desenvolvedor e fotógrafo baiano. Nesta coleção, fotografei a Caatinga em flor, entre o
        azul do céu e o chão de terra.
      </p>
      <a class="link" href="https://unsplash.com/@cassiodourado" target="_blank" rel="noopener"
        >Portfólio no Unsplash ↗</a
      >
      <form method="dialog"><button class="button button--outline">Fechar</button></form>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import CartDialog from '@/components/CartDialog.vue'
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'

const about = ref<HTMLDialogElement>()
</script>

<style scoped lang="scss" src="@/assets/styles/layouts/default-layout.scss"></style>
