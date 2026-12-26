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
const looks = {
  slim: { name: "Slim", track: "w-1.5 rounded-full", thumb: "rounded-full bg-ink" },
  round: { name: "Round", track: "w-5 rounded-full bg-ink/12 p-1", thumb: "rounded-full bg-bolt" },
  block: { name: "Block", track: "w-8 bg-ink/12", thumb: "grip bg-green" },
};
const look = ref<keyof typeof looks>("round");
</script>

<template>
  <div class="flex flex-col gap-10">
    <LibraryIntro
      name="Scrollbar"
      href="https://github.com/Ez-Kits/scrollbar"
      link="See Scrollbar on GitHub"
    >A scrollbar you style yourself, identical in every browser.</LibraryIntro>
    <div role="group" aria-label="Scrollbar style" class="flex gap-2">
      <button
        v-for="(option, key) in looks"
        :key="key"
        type="button"
        :aria-pressed="look === key"
        class="flex min-h-28 max-w-24 flex-1 flex-col items-center justify-between rounded-2xl border py-3 text-[15px] font-semibold"
        :class="look === key ? 'border-ink bg-panel' : 'border-line text-soft hover:border-soft'"
        @click="look = key"
      >
        <span aria-hidden="true" class="h-14" :class="option.track"><span class="block h-7" :class="option.thumb" /></span>
        {{ option.name }}
      </button>
    </div>
  </div>
  <div class="window relative h-[clamp(400px,42vw,540px)]">
    <div
      ref="area"
      class="no-native-bar absolute inset-0 overflow-y-auto py-4 pr-24 pl-[clamp(22px,3.4vw,48px)] text-[clamp(19px,2vw,25px)] leading-[1.35]"
      tabindex="0"
      role="region"
      aria-label="Scrolling example"
    >
      <p v-for="tip in tips" :key="tip" class="py-[clamp(20px,2.8vw,36px)] text-pretty">{{ tip }}</p>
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
