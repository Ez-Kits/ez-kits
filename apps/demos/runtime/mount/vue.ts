import { type App, type Component, createApp, h } from "vue";

export const mounter =
  (setUp?: (app: App) => void) => (components: Component[], target: Element) => {
    const app = createApp(() => components.map((component) => h(component)));
    setUp?.(app);
    app.config.errorHandler = (error) => {
      throw error;
    };
    app.mount(target);
    return () => app.unmount();
  };
