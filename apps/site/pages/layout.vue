<script setup lang="ts">
import { type Framework, frameworkNames } from "@ez-kits/docs-kit/schema";
import { useFrontmatter } from "@void/md";
import pages from "@void/md/pages";
import SearchDialog from "@/components/SearchDialog.vue";
import SiteHeader from "@/components/SiteHeader.vue";
import SiteLinks from "@/components/SiteLinks.vue";
import { aroundPage, placeIn, type Section } from "@/components/sections";
import data from "@/generated/libraries.json";
import "@/styles/site.css";

interface LibraryData {
  name: string;
  status: string;
  repository: string;
  platforms: { id: string; name: string }[];
  sections: Record<string, Section>;
}

const matter = useFrontmatter() as {
  title?: string;
  description?: string;
  library?: string;
  /** Platform and framework, such as web/react. */
  variant?: string;
  page?: string;
};
const library = matter.library
  ? (data as unknown as Record<string, LibraryData>)[matter.library]
  : undefined;
const base = `/${matter.library}/${matter.variant}`;
const section = library?.sections[matter.variant!];
const { platform, framework, frameworks = [], sidebar = [] } = section ?? {};
/** Undefined where there is one set of pages, which fits every reader. */
const choice = frameworks.length > 1 ? framework : undefined;
/** The readers of other frameworks find the first one's pages. */
const searchedFor = (Object.keys(frameworkNames) as Framework[]).filter((name) =>
  name === framework || (framework === frameworks[0] && !frameworks.includes(name)));
const platformName = library?.platforms.find(({ id }) => id === platform)?.name;
const { previous, next } = aroundPage(sidebar, matter.page);
const headings =
  pages.find((page) => page.path === `${base}/${matter.page}`)?.headings.filter((heading) => heading.depth === 2) ?? [];

const sections = Object.entries(library?.sections ?? {});
const placeOf = ([path, theirs]: [string, Section]) => `/${matter.library}/${path}/${placeIn(theirs.sidebar, matter.page!)}`;
/** This page for another framework on the same platform. */
const switchTo = (name: Framework) =>
  placeOf(sections.find(([, other]) => other.platform === platform && other.framework === name)!);
/** This page on another platform, with the same framework if that has it. */
function platformLink(id: string) {
  const theirs = sections.filter(([, other]) => other.platform === id);
  const same = theirs.find(([, other]) => other.framework === framework) ?? theirs[0]!;
  return {
    href: placeOf(same),
    // site.js picks the reader's own framework when this page does not say it.
    "data-places": !choice && theirs.length > 1
      ? JSON.stringify(Object.fromEntries(theirs.map((other) => [other[1].framework, placeOf(other)])))
      : undefined,
  };
}
const step = "plain flex min-h-21 flex-[1_1_200px] flex-col justify-center rounded-[20px] border border-line bg-glass px-6 py-3 text-lg font-[650] hover:border-soft";
</script>

<template>
  <div v-if="library && matter.page" class="relative" :data-framework="choice" :data-platform="platform">
    <div aria-hidden="true" class="sky quiet"><div class="stars" /></div>
    <SiteHeader :library="matter.library" docs />
    <div class="relative mx-auto flex max-w-330">
      <aside id="menu" tabindex="-1" class="side panel hidden w-78 flex-none flex-col gap-6.5 pt-10 pr-6 pb-12 pl-[clamp(28px,4vw,48px)] md:flex">
        <div class="menu-top md:hidden"><SiteLinks :library="matter.library" /></div>
        <p class="leading-tight font-bold"><a :href="`/${matter.library}`" class="plain hover:underline">{{ library.name }}</a><span class="block text-[15px] font-medium text-soft">{{ library.status }}</span></p>
        <div v-if="platform">
          <p aria-hidden="true" class="mb-1.5 ml-1 text-[15px] font-medium text-soft">Platform</p>
          <details class="platforms relative">
            <summary class="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-full border border-line bg-glass px-5 text-base font-[650]">
              <span class="whitespace-nowrap"><span class="sr-only">Platform: </span>{{ platformName }}</span>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 5L7 10L12 5" /></svg>
            </summary>
            <ul class="absolute inset-x-0 z-2 mt-2 rounded-[20px] border border-line bg-panel p-2 shadow-lift">
              <li v-for="{ id, name } in library.platforms" :key="id">
                <a
                  v-bind="platformLink(id)"
                  :aria-current="id === platform ? 'true' : undefined"
                  class="flex min-h-11 items-center rounded-full px-4 text-base text-ink no-underline hover:bg-ink/10 aria-[current]:bg-ink/10 aria-[current]:font-[650]"
                >{{ name }}</a>
              </li>
            </ul>
          </details>
        </div>
        <nav v-if="choice" aria-label="Framework" class="flex rounded-full border border-line bg-glass p-[3px]">
          <a
            v-for="name in frameworks"
            :key="name"
            :href="switchTo(name)"
            :aria-current="name === framework ? 'true' : undefined"
            class="flex min-h-11 flex-1 items-center justify-center rounded-full text-[15px] font-[650] no-underline"
            :class="name === framework ? 'bg-ink text-ground hover:text-ground' : 'text-ink'"
          >{{ frameworkNames[name] }}</a>
        </nav>
        <nav :aria-label="`${library.name} pages`" class="flex flex-col gap-6.5">
          <div v-for="group in sidebar" :key="group.pages[0]!.path">
            <h2 class="mb-1.5 ml-1 text-base font-[650]">{{ group.title }}</h2>
            <ul>
              <li v-for="page in group.pages" :key="page.path">
                <a
                  :href="`${base}/${page.path}`"
                  :aria-current="page.path === matter.page ? 'page' : undefined"
                  class="-mx-3 flex min-h-10 items-center rounded-[20px] px-4 py-2 text-base leading-snug no-underline"
                  :class="[
                    page.path === matter.page ? 'bg-ink/10 font-[650] text-ink' : 'text-soft hover:text-ink',
                    { 'text-[15px]': group.title === 'API' },
                  ]"
                >{{ page.title }}</a>
              </li>
            </ul>
          </div>
        </nav>
      </aside>
      <main class="min-w-0 flex-1 px-[clamp(16px,4.5vw,60px)] pt-9 pb-18" data-pagefind-body>
        <span v-for="name in searchedFor" :key="name" hidden :data-pagefind-filter="`framework:${name}`" />
        <span hidden :data-pagefind-filter="`platform:${platform ?? 'all'}`" />
        <span v-if="platform && platform === library.platforms[0]!.id" hidden data-pagefind-filter="platform:first" />
        <h1
          class="title leading-[1.02] text-balance [overflow-wrap:anywhere]"
          :class="matter.page!.startsWith('api/') ? 'text-[clamp(28px,3.5vw,44px)]' : 'text-[clamp(44px,5vw,66px)]'"
        >{{ matter.title }}</h1>
        <p class="wrap-anywhere mt-5 max-w-[44ch] text-[22px] leading-[1.45] text-balance text-soft">{{ matter.description }}</p>
        <div class="void-md"><slot /></div>
        <nav aria-label="Previous and next page" class="mt-16 flex flex-wrap gap-4" data-pagefind-ignore>
          <a v-if="previous" :href="`${base}/${previous.path}`" :class="step"><span class="text-sm font-medium text-soft">Previous</span>{{ previous.title }}</a>
          <a v-if="next" :href="`${base}/${next.path}`" :class="step" class="text-right"><span class="text-sm font-medium text-soft">Next</span>{{ next.title }}</a>
        </nav>
      </main>
      <nav id="contents" tabindex="-1" aria-label="On this page" class="toc panel hidden w-56 flex-none pt-13 pr-6 text-[15px] leading-snug lg:block">
        <template v-if="headings.length">
          <h2 class="mb-2 font-semibold">On this page</h2>
          <a v-for="heading in headings" :key="heading.slug" :href="`#${heading.slug}`" class="block py-1.5 text-soft no-underline hover:text-ink">{{ heading.text }}</a>
        </template>
        <a :href="`${base}/${matter.page}.md`" class="mt-5 block">Plain text page</a>
        <a :href="library.repository" class="mt-2 block">{{ library.name }} on GitHub</a>
      </nav>
    </div>
  </div>
  <slot v-else />
  <footer :class="matter.page ? 'mt-10 border-t border-line' : 'horizon'">
    <div class="relative mx-auto flex max-w-310 flex-wrap items-center justify-between gap-x-7 gap-y-3 px-[clamp(16px,4vw,36px)] py-8 text-base text-soft">
      <span>Ez Kits is open source under the MIT license.</span>
      <a href="https://github.com/Ez-Kits" class="inline-flex min-h-11 items-center font-[650]">GitHub</a>
    </div>
  </footer>
  <SearchDialog />
</template>
