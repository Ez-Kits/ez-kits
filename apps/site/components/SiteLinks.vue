<script setup lang="ts">
import { siteLinks } from "./site-links";

defineProps<{ library?: string }>();
</script>

<!-- The libraries, in the phone menu. On docs pages they stay above the list of pages. -->
<template>
  <nav aria-label="Libraries" class="flex" :class="library ? 'flex-wrap gap-[5px]' : 'flex-col'">
    <a
      v-for="link in siteLinks"
      :key="link.slug"
      :href="link.href"
      class="flex items-center rounded-full font-[650] no-underline"
      :class="library
        ? ['min-h-11 border px-[clamp(9px,3.4vw,14px)] text-[15px]', link.slug === library ? 'border-ink bg-ink text-ground hover:text-ground' : 'border-line text-ink']
        : 'min-h-12 text-[19px] text-ink'"
    >{{ link.name }}</a>
  </nav>
</template>
