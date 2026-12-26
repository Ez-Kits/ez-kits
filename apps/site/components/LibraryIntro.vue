<script setup lang="ts">
defineProps<{ name: string; href: string; link: string }>();
</script>

<template>
  <div>
    <h2 class="title text-[clamp(52px,8.4vw,116px)] leading-[.94] -ml-[.045em]">{{ name }}</h2>
    <p class="mt-5 max-w-[30ch] text-[clamp(20px,1.9vw,24px)] leading-[1.4] text-pretty"><slot /></p>
    <a :href="href" class="mt-3 inline-flex min-h-11 items-center font-[600]">{{ link }}</a>
  </div>
</template>
