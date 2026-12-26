<script setup lang="ts">
import SiteHeader from "@/components/SiteHeader.vue";
</script>

<template>
  <div aria-hidden="true" class="sky"><div class="stars" /></div>
  <SiteHeader />
  <main class="relative mx-auto flex min-h-[max(760px,calc(100dvh-280px))] max-w-310 flex-col items-start gap-4 px-[clamp(16px,4vw,36px)] py-20">
    <h1 class="title text-[clamp(50px,7vw,92px)] leading-none">No page here</h1>
    <p class="text-xl">The address may have changed. Search the docs, or start from the homepage.</p>
    <a href="/" class="pill pill-quiet">Go to the homepage</a>
  </main>
</template>
