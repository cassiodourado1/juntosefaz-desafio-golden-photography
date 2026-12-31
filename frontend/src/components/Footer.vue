<template>
  <footer class="footer">
    <button type="button" aria-haspopup="dialog" @click="$emit('open-about')">
      © Cassio Dourado ↗
    </button>
    <span>Desenvolvido por Golden Tech</span>
  </footer>
</template>

<script setup lang="ts">
defineEmits<{ 'open-about': [] }>()
</script>

<style scoped lang="scss" src="@/assets/styles/components/footer.scss"></style>
