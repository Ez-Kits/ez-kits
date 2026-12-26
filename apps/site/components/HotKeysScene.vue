<script setup lang="ts">
import { type Framework, frameworkNames } from "@ez-kits/docs-kit/schema";
import { ref } from "vue";
import snippets from "@/generated/snippets.json";
import CopyButton from "./CopyButton.vue";
import KeySequence from "./KeySequence.vue";
import LibraryIntro from "./LibraryIntro.vue";

const framework = defineModel<Framework>("framework", { required: true });
const open = ref(false);
const pages = [
  { title: "Key sequences", path: "guides/sequences" },
  { title: "Global hot keys", path: "guides/global" },
  { title: "Scoped hot keys", path: "guides/scopes" },
];
</script>

<template>
  <div class="flex flex-[1_1_380px] flex-col gap-10">
    <LibraryIntro
      name="Hot Keys"
      status="0.5 alpha, for React, Vue and Solid"
      :href="`/hot-keys/${framework}/getting-started/introduction`"
      link="Read the Hot Keys docs"
    >Shortcuts, key sequences and scopes in about 3 kB.</LibraryIntro>
    <div class="flex flex-col gap-7.5">
      <KeySequence v-model:done="open" />
    </div>
  </div>
  <div class="relative min-w-0 flex-[1.25_1_460px]">
    <div class="home-code overflow-hidden rounded-2xl border border-line bg-code shadow-lift">
      <div class="flex items-center justify-between border-b border-line p-1.5">
        <div role="group" aria-label="Framework" class="flex gap-1">
          <button
            v-for="(name, key) in frameworkNames"
            :key="key"
            type="button"
            :aria-pressed="framework === key"
            class="min-h-11 rounded-lg px-3.5 text-sm font-semibold"
            :class="framework === key ? 'bg-ink text-ground' : ''"
            @click="framework = key"
          >{{ name }}</button>
        </div>
        <CopyButton :text="snippets[framework].code" />
      </div>
      <pre tabindex="0"><code v-html="snippets[framework].html" /></pre>
    </div>
    <div v-if="open" class="pop absolute inset-0 grid place-items-center rounded-2xl bg-(--veil) p-5">
      <div class="w-[min(100%,420px)] overflow-hidden rounded-[14px] border border-bolt bg-ground shadow-[0_0_60px_rgb(255_214_10/.28)]">
        <div class="flex items-center justify-between border-b border-line py-1.5 pr-1.5 pl-4.5 text-soft">
          Search docs
          <button type="button" class="min-h-11 px-3.5 text-[15px] font-semibold text-ink" @click="open = false">Close</button>
        </div>
        <ul class="p-2">
          <li v-for="(page, index) in pages" :key="page.path">
            <a
              :href="`/hot-keys/${framework}/${page.path}`"
              class="plain flex min-h-11 items-center rounded-lg px-3"
              :class="{ 'bg-panel font-semibold': index === 0 }"
            >{{ page.title }}</a>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
