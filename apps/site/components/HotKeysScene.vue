<script setup lang="ts">
import { frameworkNames } from "@ez-kits/docs-kit/schema";
import { ref } from "vue";
import snippets from "@/generated/snippets.json";
import CopyButton from "./CopyButton.vue";
import { useFramework } from "./framework";
import KeySequence from "./KeySequence.vue";
import LibraryIntro from "./LibraryIntro.vue";

/** Leaves out the name and the text, for a page that has its own. */
defineProps<{ bare?: boolean }>();
const frameworks: ("react" | "vue" | "solid")[] = ["react", "vue", "solid"];
const framework = useFramework(frameworks);
const open = ref(false);
const pages = [
  { title: "Key sequences", path: "guides/sequences" },
  { title: "Global hot keys", path: "guides/global" },
  { title: "Scoped hot keys", path: "guides/scopes" },
];
</script>

<template>
  <LibraryIntro
    v-if="!bare"
    name="Hot Keys"
    :href="`/hot-keys/${framework}/getting-started/introduction`"
    link="Read the Hot Keys docs"
  >Shortcuts, key sequences and scopes in about 3 kB.</LibraryIntro>
  <div class="relative" :class="{ 'mt-[clamp(32px,4vw,56px)]': !bare }">
    <div aria-hidden="true" class="sky stage"><div class="stars" /></div>
    <div class="relative grid gap-x-[clamp(24px,5vw,72px)] gap-y-14 md:grid-cols-[1.15fr_1fr]">
      <div class="min-w-0">
        <div class="home-code pane">
          <div class="flex items-center justify-between p-2">
            <div v-if="!bare" role="group" aria-label="Framework" class="flex gap-1">
              <button
                v-for="key in frameworks"
                :key="key"
                type="button"
                :aria-pressed="framework === key"
                class="min-h-11 rounded-xl px-4 text-[15px] font-semibold"
                :class="framework === key ? 'bg-ink/12' : 'text-soft'"
                @click="framework = key"
              >{{ frameworkNames[key] }}</button>
            </div>
            <span v-else class="pl-3.5 text-[15px] text-soft">{{ frameworkNames[framework] }}</span>
            <CopyButton :text="snippets[framework].code" />
          </div>
          <pre tabindex="0" class="pb-18!"><code v-html="snippets[framework].html" /></pre>
        </div>
        <div class="keys-over relative flex flex-wrap items-end gap-x-9 gap-y-7">
          <KeySequence v-model:done="open" />
        </div>
      </div>
      <div class="min-h-68 self-center">
        <div class="pane" :class="{ struck: open }">
          <div class="flex min-h-16 items-center justify-between pr-2 pl-6 text-lg text-soft">
            Search docs
            <button v-if="open" type="button" class="min-h-11 px-4 text-[15px] font-semibold text-ink" @click="open = false">Close</button>
            <span v-else class="pr-4 font-mono text-sm">Ctrl, K</span>
          </div>
          <ul v-if="open" class="pop border-t border-line p-3">
            <li v-for="(page, index) in pages" :key="page.path">
              <a
                :href="`/hot-keys/${framework}/${page.path}`"
                class="plain display flex min-h-14 items-center rounded-xl px-4 text-[clamp(21px,2.2vw,28px)] tracking-[-0.02em]"
                :class="index === 0 ? 'charge text-on-bolt hover:text-on-bolt' : 'hover:bg-ink/10'"
              >{{ page.title }}</a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>
