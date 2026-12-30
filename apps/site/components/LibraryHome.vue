<script setup lang="ts">
import { type Framework, frameworkNames } from "@ez-kits/docs-kit/schema";
import { type Component, computed } from "vue";
import CopyButton from "@/components/CopyButton.vue";
import { useDocs } from "@/components/framework";
import SiteHeader from "@/components/SiteHeader.vue";
import { whenSeen } from "@/components/when-seen";
import homes from "@/generated/homes.json";
import { ownName } from "@/site";

const props = defineProps<{ slug: string }>();
const library = homes.find(({ slug }) => slug === props.slug)!;
const frameworks = library.frameworks as Framework[];
/** A library without a demo here still gets the rest of the page. */
const scenes: Record<string, { is: Component; features: Component; class: string }> = {
  "hot-keys": { is: whenSeen("demo", () => import("./HotKeysScene.vue")), features: whenSeen("features", () => import("./HotKeysFeatures.vue")), class: "" },
  scrollbar: { is: whenSeen("demo", () => import("./ScrollbarScene.vue")), features: whenSeen("features", () => import("./ScrollbarFeatures.vue")), class: "grid items-center gap-x-[clamp(32px,6vw,88px)] gap-y-10 md:grid-cols-[1fr_2.4fr]" },
  sync: { is: whenSeen("demo", () => import("./SyncScene.vue")), features: whenSeen("features", () => import("./SyncFeatures.vue")), class: "" },
};
const scene = scenes[library.slug];
const LibrarySetup = whenSeen("setup", () => import("./LibrarySetup.vue"));

const about = { slug: library.slug, frameworks };
const { framework, base } = useDocs(about);
const install = computed(() => `npm i ${library.package.replace("{framework}", framework.value)}`);
</script>

<template>
  <div class="relative">
    <div aria-hidden="true" class="stars margins" />
    <div aria-hidden="true" class="sky"><div class="stars" /><div class="stars twinkle" /></div>
    <SiteHeader :library="library.slug" />
    <main class="relative mx-auto max-w-320 px-[clamp(18px,3vw,28px)]">
      <div class="pt-[clamp(56px,8vw,120px)] pb-[clamp(48px,6vw,88px)]">
        <h1 class="title -ml-[.045em] text-[clamp(60px,12.4vw,176px)] leading-[.9]">{{ ownName(library.name) }}</h1>
        <p class="mt-6 max-w-[34ch] text-[clamp(22px,2.5vw,30px)] leading-[1.3] font-[500] tracking-[-0.02em] text-balance">{{ library.description }}</p>
        <div class="mt-9 flex flex-wrap items-center gap-3.5">
          <a :href="`${base}/${library.start}`" class="pill min-h-14 bg-bolt px-8 text-lg text-on-bolt hover:text-on-bolt">Get started</a>
          <div class="flex min-h-14 max-w-full items-center rounded-full border border-line bg-glass pr-1.5 pl-6 font-mono text-[clamp(12px,3.3vw,15px)] font-medium backdrop-blur-md">
            <span class="min-w-0 wrap-anywhere">{{ install }}</span>
            <CopyButton :text="install" />
          </div>
          <div v-if="frameworks.length > 1" role="group" aria-label="Framework" class="flex gap-1">
            <button
              v-for="name in frameworks"
              :key="name"
              type="button"
              :aria-pressed="framework === name"
              class="min-h-11 rounded-full px-4 text-[15px] font-semibold"
              :class="framework === name ? 'bg-ink/12' : 'text-soft'"
              @click="framework = name"
            >{{ frameworkNames[name] }}</button>
          </div>
        </div>
      </div>
      <section v-if="scene" id="demo" aria-label="Demo" :class="scene.class">
        <component :is="scene.is" bare />
      </section>
      <div v-if="scene" id="features"><component :is="scene.features" v-bind="about" /></div>
      <div id="setup"><LibrarySetup v-bind="about" /></div>
      <section class="feature">
        <h2 class="title text-[clamp(34px,4.4vw,60px)] leading-[1.02]">{{ scene ? "And there is more" : "What it does" }}</h2>
        <ul class="mt-8 grid gap-x-[clamp(32px,6vw,88px)] md:grid-cols-2">
          <li v-for="item in library.highlights" :key="item.title" class="border-t border-line">
            <a :href="`${base}/${item.page}`" class="group plain block h-full py-6">
              <h3 class="text-[22px] leading-snug font-[650] underline decoration-transparent underline-offset-4 group-hover:decoration-green">{{ item.title }}</h3>
              <p class="mt-1 max-w-[48ch] text-soft">{{ item.text }}</p>
            </a>
          </li>
        </ul>
      </section>
      <section class="feature">
        <h2 class="title text-[clamp(44px,7.4vw,104px)] leading-[.96] text-balance">Try {{ ownName(library.name) }}</h2>
        <div class="mt-8 flex flex-wrap items-center gap-2.5">
          <a :href="`${base}/${library.start}`" class="pill min-h-14 bg-bolt px-8 text-lg text-on-bolt hover:text-on-bolt">Get started</a>
          <a :href="library.repository" class="pill pill-quiet min-h-14">GitHub</a>
          <a :href="`https://www.npmjs.com/package/${library.package.replace('{framework}', framework)}`" class="pill pill-quiet min-h-14">npm</a>
          <p class="ml-2 text-soft">Version {{ library.status }}. MIT license.</p>
        </div>
      </section>
    </main>
  </div>
</template>
