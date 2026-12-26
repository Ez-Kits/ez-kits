<script setup lang="ts">
import { siteLinks } from "./site-links";
import SiteLinks from "./SiteLinks.vue";
import SiteLogo from "./SiteLogo.vue";

defineProps<{
  library?: string;
  /** A docs page brings its own menu, and has contents to list. */
  docs?: boolean;
}>();
</script>

<template>
  <header class="bar mx-auto mt-3 flex w-[min(100%-24px,1280px)] items-center gap-x-[clamp(4px,1.6vw,20px)] py-1.5 pr-1.5 pl-[clamp(8px,3.6vw,20px)]">
    <a href="/" class="plain display flex items-center gap-2.5 text-[21px] tracking-[-0.01em] whitespace-nowrap">
      <SiteLogo /><span :class="{ 'sr-only md:not-sr-only': docs }">Ez Kits</span>
    </a>
    <nav aria-label="Libraries" class="ml-3 hidden gap-1 text-[15px] font-[550] md:flex">
      <a
        v-for="link in siteLinks"
        :key="link.slug"
        :href="link.href"
        :data-library="link.slug"
        class="flex min-h-11 items-center rounded-full px-4 no-underline"
        :class="link.slug === library ? 'bg-ink/10 text-ink' : 'text-soft'"
      >{{ link.name }}</a>
    </nav>
    <div class="flex-1" />
    <button
      v-if="docs"
      type="button"
      data-opens="contents"
      aria-expanded="false"
      aria-controls="contents"
      class="min-h-11 rounded-full px-[clamp(8px,3vw,14px)] text-[15px] font-[600] whitespace-nowrap aria-expanded:bg-ink/10 lg:hidden"
    >On this page</button>
    <button
      type="button"
      data-open-search
      class="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border-line text-[15px] whitespace-nowrap text-soft md:border md:px-4"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="7" cy="7" r="5" />
        <path d="M11 11L15 15" />
      </svg>
      <span class="sr-only md:not-sr-only">Search docs</span>
      <kbd class="ml-3 hidden font-mono text-[13px] font-medium lg:inline"><span class="keys-other">Ctrl K</span><span class="keys-mac">⌘ K</span></kbd>
    </button>
    <button type="button" data-toggle-theme aria-label="Switch between light and dark" class="hidden size-11 place-items-center rounded-full md:grid">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
        <circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="M9 1.5A7.5 7.5 0 0 1 9 16.5Z" fill="currentColor" />
      </svg>
    </button>
    <button
      type="button"
      data-opens="menu"
      aria-expanded="false"
      aria-controls="menu"
      class="flex min-h-11 items-center gap-2 rounded-full border border-line px-[clamp(10px,3.4vw,16px)] text-[15px] font-[600] aria-expanded:bg-ink/10 md:hidden"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M1 5H15M1 11H15" />
      </svg>
      Menu
    </button>
  </header>
  <!-- On docs pages, the list of pages is the menu. -->
  <div v-if="!docs" id="menu" tabindex="-1" class="panel hidden flex-col gap-5">
    <SiteLinks />
    <button type="button" data-toggle-theme class="min-h-11 rounded-full border border-line bg-glass px-4 text-base font-medium">Switch light or dark</button>
  </div>
</template>
