<script setup lang="ts">
import { VerticalScrollBar } from "@ez-kits/scrollbar-vue";
import { ref } from "vue";
import LibraryIntro from "./LibraryIntro.vue";

const area = ref<HTMLElement>();
const tips = [
  "Give the wrapper a height, or the content has nothing to overflow.",
  "Put all your content inside one child. That child becomes the scroll area.",
  "Pass a style or class to size and place the wrapper.",
  "Use scrollerProps to reach the inner scrolling element.",
  "Show one bar, both, or build your own.",
  "Style the track and thumb to match your app.",
  "The bar looks the same in Chrome, Firefox and Safari.",
];
</script>

<template>
  <div class="relative h-95 min-w-0 flex-[1.25_1_460px] overflow-hidden rounded-2xl border border-line bg-code shadow-lift">
    <div
      ref="area"
      class="no-native-bar h-full overflow-y-auto py-3.5 pr-21 pl-[clamp(20px,3vw,34px)] text-lg"
      tabindex="0"
      role="region"
      aria-label="Scrolling example"
    >
      <p v-for="tip in tips" :key="tip" class="border-b border-line py-4.5">{{ tip }}</p>
    </div>
    <VerticalScrollBar
      :container="area"
      class="absolute inset-y-4.5 right-6 w-4.5 rounded-[9px] bg-panel shadow-[inset_0_0_0_1px_var(--line)]"
      :thumb-props="{ class: 'mx-[3px] h-(--thumb-size) translate-y-(--thumb-offset) rounded-md bg-linear-to-b from-[#ffe95c] to-green shadow-[0_0_22px_var(--thumb-glow)]' }"
    />
  </div>
  <LibraryIntro
    class="flex-[1_1_380px]"
    name="Scrollbar"
    status="2.0 stable, for React, Vue and Solid"
    href="https://github.com/Ez-Kits/scrollbar"
    link="See Scrollbar on GitHub"
  >A scrollbar you style yourself, identical in every browser.</LibraryIntro>
</template>
