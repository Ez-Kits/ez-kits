import type { Framework } from "@ez-kits/docs-kit/schema";
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import homes from "@/generated/homes.json";

/** What the reader chose, on this page or on an earlier one. Only set in the browser. */
const chosen = ref<Framework>();

/**
 * The reader's framework, if it is one of these. Parts of a page start at
 * different times (see when-seen.ts), and Vue throws away the HTML of a part
 * whose props change before it starts. So each part reads the choice here once
 * it has started, and none gets it from its parent.
 */
export function useFramework<Name extends Framework>(frameworks: Name[]) {
  /** Starts as the one in the page's HTML. */
  const framework = shallowRef(frameworks[0]!);
  const isOne = (name: Framework | undefined): name is Name => (frameworks as Framework[]).includes(name!);
  onMounted(() => {
    // A library for one framework says nothing about the reader's own.
    if (frameworks.length === 1) return;
    chosen.value ??= (localStorage.getItem("ez-framework") as Framework | null) ?? undefined;
    if (isOne(chosen.value)) framework.value = chosen.value;
    watch(chosen, (value) => {
      if (isOne(value)) framework.value = value;
    });
    watch(framework, (value) => {
      chosen.value = value;
      localStorage.setItem("ez-framework", value);
    });
  });
  return framework;
}

const homeOf = (slug: string) => homes.find((home) => home.slug === slug)!;

/** The first page of a library's docs, for its first framework. */
export function startOf(slug: string) {
  const { root, frameworks, start } = homeOf(slug);
  return `${root}/${frameworks[0]}/${start}`;
}

/** Where the docs of a library are for the reader's framework. */
export function useDocs({ slug, frameworks }: { slug: string; frameworks: Framework[] }) {
  const framework = useFramework(frameworks);
  return { framework, base: computed(() => `${homeOf(slug).root}/${framework.value}`) };
}
