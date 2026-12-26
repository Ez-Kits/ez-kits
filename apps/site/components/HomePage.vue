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

const section =
  "mx-auto flex max-w-310 flex-wrap items-center gap-x-18 gap-y-10 px-[clamp(16px,4vw,36px)] py-[clamp(44px,5.6vw,76px)]";
</script>

<template>
  <div class="relative overflow-hidden bg-(image:--sky)">
    <div aria-hidden="true" class="streaks" />
    <div :key="strikes" aria-hidden="true" class="flash" :class="{ again: strikes }" />
    <SiteHeader />
    <h1 :key="strikes" aria-label="Ez Kits" class="word display" :class="{ again: strikes }">
      <span aria-hidden="true" class="word-ez">Ez</span>
      <button type="button" class="word-bolt" aria-label="Strike the bolt again" @click="strikes++">
        <img src="/bolt.svg" alt="">
      </button>
      <span aria-hidden="true" class="word-kits">Kits</span>
    </h1>
    <div class="relative mx-auto flex max-w-310 flex-wrap items-end justify-between gap-x-12 gap-y-7 px-[clamp(16px,4vw,36px)] pb-[clamp(48px,6vw,72px)]">
      <p class="flex-[0_1_460px] text-[clamp(22px,2.5vw,30px)] leading-[1.3] font-[550] tracking-[-0.01em] text-balance">
        Small libraries for hot keys, scrollbars and offline sync.
      </p>
      <div class="flex flex-wrap items-center gap-3.5">
        <a href="#hot-keys" class="inline-flex min-h-14 items-center rounded-xl bg-bolt px-7 text-lg font-[750] text-on-bolt no-underline hover:text-on-bolt">Try them</a>
        <div class="flex min-h-14 items-center rounded-xl border border-line bg-glass pr-1 pl-4.5 font-mono text-[clamp(12px,3.3vw,15px)] font-medium">
          <span>npm i @ez-kits/hot-keys-{{ framework }}</span>
          <CopyButton :text="`npm i @ez-kits/hot-keys-${framework}`" />
        </div>
      </div>
    </div>
  </div>
  <main>
    <section id="hot-keys" :class="section"><HotKeysScene v-model:framework="framework" /></section>
    <section id="scrollbar" :class="section" class="flex-wrap-reverse!"><ScrollbarScene /></section>
    <section id="sync" :class="section"><SyncScene /></section>
  </main>
</template>
