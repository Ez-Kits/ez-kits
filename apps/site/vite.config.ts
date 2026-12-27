import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { voidMarkdown } from "@void/md/plugin";
import { voidVue } from "@void/vue/plugin";
import { defineConfig, type Plugin } from "vite";
import { voidPlugin } from "void";
import { codeThemes } from "./site.ts";

/** Cloudflare finds /demos/x in demos/x.html. This does the same in development. */
const demoAddresses: Plugin = {
  name: "demo-addresses",
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      request.url = request.url!.replace(/^(\/demos\/[^?.]+)(?=\?|$)/, "$1.html");
      next();
    });
  },
};

/**
 * The "#" beside a heading is hidden from screen readers, so the Tab key has to
 * skip it too. The table of contents leads to the same places.
 */
const quietAnchors: Plugin = {
  name: "quiet-anchors",
  transform(code, id) {
    if (!id.split("?")[0]!.endsWith(".md")) return;
    return code.replace(/(class=(\\?["'])header-anchor\2)/g, "$1 tabindex=$2-1$2");
  },
};

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  plugins: [
    demoAddresses,
    voidPlugin(),
    voidVue(),
    voidMarkdown({ themes: codeThemes }),
    quietAnchors,
    tailwindcss(),
  ],
});
