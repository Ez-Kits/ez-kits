<script setup lang="ts">
import SiteHeader from "@/components/SiteHeader.vue";
</script>

<template>
  <SiteHeader />
  <main class="mx-auto flex max-w-310 flex-col items-start gap-4 px-[clamp(16px,4vw,36px)] py-20">
    <h1 class="display text-[clamp(50px,7vw,92px)] leading-none">No page here</h1>
    <p class="text-xl">The address may have changed. Search the docs, or start from the homepage.</p>
    <a href="/" class="inline-flex min-h-11 items-center font-[650]">Go to the homepage</a>
  </main>
</template>
