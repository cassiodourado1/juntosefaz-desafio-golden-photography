<template>
  <main class="home">
    <h1 class="home__title">Golden <em class="home__accent">Photography</em></h1>
  </main>
</template>

<style scoped>
@reference '../assets/styles/main.css';

.home {
  @apply mx-auto grid min-h-dvh w-[88%] max-w-[1500px] place-items-center;
}

.home__title {
  @apply text-center font-display text-5xl leading-none tracking-tight md:text-7xl lg:text-8xl;
}

.home__accent {
  @apply text-gold italic;
}
</style>
