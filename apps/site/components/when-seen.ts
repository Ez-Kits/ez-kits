import { type Component, defineAsyncComponent, hydrateOnVisible } from "vue";

/**
 * A part of a page further down. The page holds its HTML from the start, and the
 * browser gets its code when the reader comes near.
 */
export const whenSeen = (loader: () => Promise<{ default: Component }>) =>
  defineAsyncComponent({ loader, hydrate: hydrateOnVisible({ rootMargin: "400px" }) });
