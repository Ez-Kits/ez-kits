<script setup lang="ts">
defineProps<{ name: string; status: string; href: string; link: string }>();
</script>

<template>
  <div class="flex flex-col items-start gap-3">
    <h2 class="display text-[clamp(52px,7.4vw,92px)] leading-[.95]">{{ name }}</h2>
    <p class="max-w-[34ch] text-xl leading-normal text-pretty"><slot /></p>
    <p class="text-base text-soft">{{ status }}</p>
    <a :href="href" class="inline-flex min-h-11 items-center font-[650]">{{ link }}</a>
  </div>
</template>
