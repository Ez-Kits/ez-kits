<script setup lang="ts">
import type { Framework } from "@ez-kits/docs-kit/schema";
import { onMounted, ref, watch } from "vue";
import CopyButton from "@/components/CopyButton.vue";
import HotKeysScene from "@/components/HotKeysScene.vue";
import ScrollbarScene from "@/components/ScrollbarScene.vue";
import SiteHeader from "@/components/SiteHeader.vue";
import SyncScene from "@/components/SyncScene.vue";

const framework = ref<Framework>("react");
const strikes = ref(0);

onMounted(() => {
  const saved = localStorage.getItem("ez-framework");
  if (saved === "vue" || saved === "solid") framework.value = saved;
  watch(framework, (value) => localStorage.setItem("ez-framework", value));
});

const libraries = [
  { name: "Hot Keys", status: "0.5 alpha", frameworks: "React, Vue, Solid", install: "@ez-kits/hot-keys-react" },
  { name: "Scrollbar", status: "2.0 stable", frameworks: "React, Vue, Solid", install: "@ez-kits/scrollbar-react" },
  { name: "Sync", status: "0.4, API may still change", frameworks: "React", install: "@ez-kits/sync-client-react" },
];
</script>

<template>
  <div class="relative">
    <div aria-hidden="true" class="stars margins" />
    <div aria-hidden="true" class="sky"><div class="stars" /><div class="stars twinkle" /></div>
    <div :key="strikes" aria-hidden="true" class="flash" :class="{ again: strikes }" />
    <SiteHeader />
    <h1 :key="strikes" aria-label="Ez Kits" class="word display" :class="{ again: strikes }">
      <span aria-hidden="true" class="word-ez">Ez</span>
      <button type="button" class="word-bolt" aria-label="Strike the bolt again" @click="strikes++">
        <img src="/bolt.svg" alt="">
      </button>
      <span aria-hidden="true" class="word-kits">Kits</span>
    </h1>
    <div class="relative mx-auto flex max-w-320 flex-wrap items-end justify-between gap-x-12 gap-y-7 px-[clamp(18px,3vw,28px)] pb-[clamp(56px,7vw,96px)]">
      <p class="flex-[0_1_460px] text-[clamp(22px,2.5vw,30px)] leading-[1.3] font-[500] tracking-[-0.02em] text-balance">
        Small libraries for hot keys, scrollbars and offline sync.
      </p>
      <div class="flex flex-wrap items-center gap-3.5">
        <a href="#hot-keys" class="pill min-h-14 bg-bolt px-8 text-lg text-on-bolt hover:text-on-bolt">See the demos</a>
        <div class="flex min-h-14 items-center rounded-full border border-line bg-glass pr-1.5 pl-6 backdrop-blur-md font-mono text-[clamp(12px,3.3vw,15px)] font-medium">
          <span>npm i @ez-kits/hot-keys-{{ framework }}</span>
          <CopyButton :text="`npm i @ez-kits/hot-keys-${framework}`" />
        </div>
      </div>
    </div>
    <main class="relative mx-auto max-w-320 px-[clamp(18px,3vw,28px)]">
      <section id="hot-keys" class="pt-[clamp(24px,4vw,56px)]">
        <HotKeysScene v-model:framework="framework" />
      </section>
      <section id="scrollbar" class="relative grid items-center gap-x-[clamp(32px,6vw,88px)] gap-y-10 pt-[clamp(110px,14vw,200px)] md:grid-cols-[1fr_1.25fr]">
        <div aria-hidden="true" class="sky stage flip"><div class="stars" /></div>
        <ScrollbarScene />
      </section>
      <section id="sync" class="pt-[clamp(110px,14vw,200px)]">
        <SyncScene />
      </section>
      <section class="pt-[clamp(110px,14vw,200px)]">
        <h2 class="title text-[clamp(34px,4vw,54px)] leading-tight">Which ones are ready</h2>
        <ul class="mt-6">
          <li
            v-for="library in libraries"
            :key="library.name"
            class="grid items-center gap-x-6 gap-y-1 border-b border-line py-6 md:grid-cols-[1.1fr_1.2fr_1fr_1.7fr]"
          >
            <h3 class="display text-[28px] tracking-[-0.02em]">{{ library.name }}</h3>
            <p>{{ library.status }}</p>
            <p class="text-soft">{{ library.frameworks }}</p>
            <p class="flex items-center justify-between font-mono text-[14px]">
              {{ library.install }}<CopyButton :text="`npm i ${library.install}`" />
            </p>
          </li>
        </ul>
      </section>
      <section class="grid gap-x-16 gap-y-6 pt-[clamp(80px,9vw,130px)] md:grid-cols-2">
        <h2 class="title text-[clamp(34px,4vw,54px)] leading-tight text-balance">Your coding agent can read these docs too</h2>
        <div class="text-lg">
          <p class="max-w-[46ch]">Add <code class="font-mono text-[.9em]">.md</code> to any docs address to get the page as plain text. One file lists them all.</p>
          <a href="/llms.txt" class="mt-3 inline-flex min-h-11 items-center font-[600]">Open llms.txt</a>
        </div>
      </section>
    </main>
  </div>
</template>
