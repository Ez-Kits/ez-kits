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
  <LibraryIntro
    name="Hot Keys"
    :href="`/hot-keys/${framework}/getting-started/introduction`"
    link="Read the Hot Keys docs"
  >Shortcuts, key sequences and scopes in about 3 kB.</LibraryIntro>
  <div class="mt-[clamp(32px,4vw,56px)]">
    <div class="window grid md:grid-cols-[1.12fr_1fr]">
      <div class="home-code min-w-0">
        <div class="flex items-center justify-between p-2">
          <div role="group" aria-label="Framework" class="flex gap-1">
            <button
              v-for="(name, key) in frameworkNames"
              :key="key"
              type="button"
              :aria-pressed="framework === key"
              class="min-h-11 rounded-xl px-4 text-[15px] font-semibold"
              :class="framework === key ? 'bg-ink/12' : 'text-soft'"
              @click="framework = key"
            >{{ name }}</button>
          </div>
          <CopyButton :text="snippets[framework].code" />
        </div>
        <pre tabindex="0" class="md:min-h-104"><code v-html="snippets[framework].html" /></pre>
      </div>
      <div class="relative wallpaper min-h-104 overflow-hidden p-[clamp(16px,2.6vw,36px)]">
        <div class="h-full rounded-2xl bg-ground/92 p-[clamp(18px,2.4vw,32px)] ring-1 ring-line">
          <p class="text-sm text-soft">Example editor</p>
          <p class="mt-3 text-[26px] leading-tight font-[640] tracking-[-0.02em]">Weekend in Da Lat</p>
          <p class="mt-3 max-w-[36ch] text-soft">Take the early bus on Saturday. Walk around the lake, then find a place for hot soy milk at the night market.</p>
          <p class="mt-3 max-w-[36ch] text-soft">Rent a scooter on Sunday and ride out to the waterfall. Bring a rain jacket, and leave before noon to miss the crowds.</p>
        </div>
        <div v-if="open" class="pop absolute inset-x-[clamp(28px,4.6vw,64px)] top-[clamp(28px,4.6vw,68px)] rounded-2xl bg-ground shadow-lift ring-1 ring-bolt">
          <div class="flex items-center justify-between border-b border-line py-1.5 pr-1.5 pl-5 text-soft">
            Search docs
            <button type="button" class="min-h-11 px-3.5 text-[15px] font-semibold text-ink" @click="open = false">Close</button>
          </div>
          <ul class="p-2">
            <li v-for="(page, index) in pages" :key="page.path">
              <a
                :href="`/hot-keys/${framework}/${page.path}`"
                class="plain flex min-h-11 items-center rounded-lg px-3"
                :class="{ 'bg-ink/10 font-semibold': index === 0 }"
              >{{ page.title }}</a>
            </li>
          </ul>
        </div>
      </div>
    </div>
    <div class="keys-over relative flex flex-wrap items-end gap-x-8 gap-y-7">
      <KeySequence v-model:done="open" />
    </div>
  </div>
</template>
