<script setup lang="ts">
import { VerticalScrollBar } from "@ez-kits/scrollbar-vue";
import { ref } from "vue";
import LibraryIntro from "./LibraryIntro.vue";

/** Leaves out the name and the text, for a page that has its own. */
defineProps<{ bare?: boolean }>();
const area = ref<HTMLElement>();
const tips = [
  "Give the area a height, or the content has nothing to overflow.",
  "Draw the track and the thumb with your own CSS. The library adds none.",
  "Hide the browser's own scrollbar with scrollbar-width: none.",
  "Use scrollerProps to reach the inner scrolling element.",
  "Show one bar, both, or build your own.",
  "Style the track and thumb to match your app.",
  "The bar looks the same in Chrome, Firefox and Safari.",
];
const looks = {
  slim: { name: "Slim", track: "w-1.5 rounded-full bg-ink/12", thumb: "rounded-full metal", small: "" },
  round: { name: "Round", track: "w-5 rounded-full bg-ink/12", thumb: "rounded-full charge", small: "" },
  sharp: { name: "Sharp", track: "w-7 bg-linear-to-r from-transparent from-48% via-ink/25 via-50% to-transparent to-52%", thumb: "shard", small: "small" },
};
const look = ref<keyof typeof looks>("round");
</script>

<template>
  <div class="flex flex-col gap-10">
    <LibraryIntro
      v-if="!bare"
      name="Scrollbar"
      href="/scrollbar/react/getting-started/introduction"
      link="Read the Scrollbar docs"
    >A scrollbar you style yourself, identical in every browser.</LibraryIntro>
    <div role="group" aria-label="Scrollbar style" class="flex gap-2">
      <button
        v-for="(option, key) in looks"
        :key="key"
        type="button"
        :aria-pressed="look === key"
        class="flex min-h-28 max-w-24 flex-1 flex-col items-center justify-between pane rounded-2xl py-3 text-[15px] font-semibold"
        :class="look === key ? 'border-bolt' : 'border-line text-soft hover:border-soft'"
        @click="look = key"
      >
        <span aria-hidden="true" class="h-14" :class="option.track"><span class="block h-7" :class="[option.thumb, option.small]" /></span>
        {{ option.name }}
      </button>
    </div>
  </div>
  <div class="pane relative h-[clamp(400px,42vw,540px)]">
    <div
      ref="area"
      class="lines display no-native-bar absolute inset-0 overflow-y-auto py-4 pr-24 pl-[clamp(22px,3.4vw,48px)] text-[clamp(24px,3vw,40px)] leading-[1.12]"
      tabindex="0"
      role="region"
      aria-label="Scrolling example"
    >
      <p v-for="tip in tips" :key="tip" class="py-[clamp(14px,1.8vw,24px)] text-balance">{{ tip }}</p>
    </div>
    <div class="absolute inset-y-6 right-6 flex w-8 justify-center">
      <VerticalScrollBar
        :key="look"
        :container="area"
        class="h-full"
        :class="looks[look].track"
        :thumb-props="{ class: ['h-(--thumb-size) translate-y-(--thumb-offset)', looks[look].thumb] }"
      />
    </div>
  </div>
</template>
