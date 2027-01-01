import { type Component, mount, unmount } from "svelte";

/** `context` is what the components find with `getContext`. */
export const mounter =
  (context?: Map<unknown, unknown>) => (components: Component[], target: Element) => {
    const mounted = components.map((component) => mount(component, { target, context }));
    return () => {
      for (const component of mounted) void unmount(component);
    };
  };
