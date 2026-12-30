import { type Component, defineAsyncComponent } from "vue";

/** Resolves when the element is on the screen, or nearly. */
const near = (id: string) =>
  new Promise<void>((resolve) => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return;
        observer.disconnect();
        resolve();
      },
      { rootMargin: "400px" },
    );
    observer.observe(document.getElementById(id)!);
  });

/**
 * A part of a page further down, inside the element with this id. The page holds
 * its HTML from the start, and the browser gets its code when the reader comes
 * near. Vue's own hydrateOnVisible only waits to run the code: it still loads it
 * at once.
 */
export const whenSeen = (id: string, load: () => Promise<{ default: Component }>) =>
  defineAsyncComponent(async () => {
    if (!import.meta.env.SSR) await near(id);
    return load();
  });
