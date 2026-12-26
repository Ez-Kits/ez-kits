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
</script>

<template>
  <div class="relative">
    <div aria-hidden="true" class="stars" />
    <div aria-hidden="true" class="sky"><div class="stars twinkle" /></div>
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
        <a href="#hot-keys" class="pill min-h-14 bg-bolt px-8 text-lg text-on-bolt shadow-[0_0_50px_rgb(255_200_0/.35)] hover:text-on-bolt">Try them</a>
        <div class="flex min-h-14 items-center rounded-full border border-line bg-glass pr-1.5 pl-6 backdrop-blur-md font-mono text-[clamp(12px,3.3vw,15px)] font-medium">
          <span>npm i @ez-kits/hot-keys-{{ framework }}</span>
          <CopyButton :text="`npm i @ez-kits/hot-keys-${framework}`" />
        </div>
      </div>
    </div>
    <main class="relative mx-auto grid max-w-320 gap-[clamp(14px,1.8vw,22px)] px-[clamp(12px,2vw,20px)] md:grid-cols-12">
      <section id="hot-keys" class="pane flex flex-wrap items-center gap-x-16 gap-y-10 p-[clamp(22px,4vw,56px)] [--hue:var(--gold)] md:col-span-12">
        <HotKeysScene v-model:framework="framework" />
      </section>
      <section id="scrollbar" class="pane flex flex-col justify-between gap-9 p-[clamp(22px,3vw,40px)] [--from:20%] [--hue:var(--leaf)] md:col-span-5">
        <ScrollbarScene />
      </section>
      <section id="sync" class="pane flex flex-col justify-between gap-9 p-[clamp(22px,3vw,40px)] [--hue:var(--violet)] md:col-span-7">
        <SyncScene />
      </section>
    </main>
  </div>
</template>
