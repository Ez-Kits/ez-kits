<script setup lang="ts">
defineProps<{ name: string; status: string; href: string; link: string }>();
</script>

<template>
  <div class="flex flex-col items-start gap-3.5">
    <h2 class="title text-[clamp(44px,5vw,68px)] leading-none">{{ name }}</h2>
    <p class="max-w-[34ch] text-xl leading-normal text-pretty"><slot /></p>
    <p class="text-base text-soft">{{ status }}</p>
    <a :href="href" class="pill pill-quiet mt-2">{{ link }}</a>
  </div>
</template>
