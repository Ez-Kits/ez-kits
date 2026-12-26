import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { voidMarkdown } from "@void/md/plugin";
import { voidVue } from "@void/vue/plugin";
import { defineConfig } from "vite";
import { voidPlugin } from "void";
import { codeThemes } from "./site.ts";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  plugins: [
    voidPlugin(),
    voidVue(),
    voidMarkdown({ themes: codeThemes }),
    tailwindcss(),
  ],
});
