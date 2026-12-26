<script setup lang="ts">
import SiteLogo from "./SiteLogo.vue";

defineProps<{ library?: string }>();

const links = [
  { slug: "hot-keys", name: "Hot Keys", href: "/hot-keys/react/getting-started/introduction" },
  { slug: "scrollbar", name: "Scrollbar", href: "/scrollbar/react/getting-started/introduction" },
  { slug: "sync", name: "EzSync", href: "/sync/react/getting-started/introduction" },
];
</script>

<template>
  <header class="bar mx-auto mt-3 flex w-[min(100%-24px,1280px)] items-center gap-x-[clamp(4px,1.6vw,20px)] py-1.5 pr-1.5 pl-[clamp(8px,3.6vw,20px)]">
    <a href="/" class="plain display flex items-center gap-2.5 text-[21px] tracking-[-0.01em] whitespace-nowrap">
      <SiteLogo />Ez Kits
    </a>
    <nav aria-label="Libraries" class="ml-3 hidden gap-1 text-[15px] font-[550] md:flex">
      <a
        v-for="link in links"
        :key="link.slug"
        :href="link.href"
        :data-library="link.slug"
        class="flex min-h-11 items-center rounded-full px-4 no-underline"
        :class="link.slug === library ? 'bg-ink/10 text-ink' : 'text-soft'"
      >{{ link.name }}</a>
    </nav>
    <div class="flex-1" />
    <button
      type="button"
      data-open-search
      class="flex min-h-11 items-center gap-2 rounded-full border border-line px-[clamp(8px,3.4vw,16px)] text-[15px] whitespace-nowrap text-soft"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="7" cy="7" r="5" />
        <path d="M11 11L15 15" />
      </svg>
      Search docs
      <kbd data-search-keys class="ml-3 hidden font-mono text-[13px] font-medium md:inline">Ctrl K</kbd>
    </button>
    <button type="button" data-toggle-theme aria-label="Switch between light and dark" class="grid size-11 place-items-center rounded-full">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
        <circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="M9 1.5A7.5 7.5 0 0 1 9 16.5Z" fill="currentColor" />
      </svg>
    </button>
  </header>
</template>
