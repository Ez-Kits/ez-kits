<script setup lang="ts">
defineProps<{ title: string; href: string; link: string }>();
</script>

<template>
  <div>
    <h2 class="title text-[clamp(34px,4.4vw,60px)] leading-[1.02] text-balance">{{ title }}</h2>
    <p class="mt-4 max-w-[42ch] text-[clamp(18px,1.6vw,21px)] leading-[1.5] text-pretty"><slot /></p>
    <a :href="href" class="mt-2 inline-flex min-h-11 items-center font-[600]">{{ link }}</a>
  </div>
</template>
