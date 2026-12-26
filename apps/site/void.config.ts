import { defineConfig } from "void/config";
import { siteTitle } from "./seo.ts";
import { siteDescription } from "./site.ts";

// Runs before the first paint, so the page never flashes the other theme.
const applyTheme = `try{const t=localStorage.getItem("ez-theme");if(t)document.documentElement.dataset.theme=t}catch{}`;

export default defineConfig({
  output: "static",
  head: {
    title: siteTitle,
    titleTemplate: "%s | Ez Kits",
    htmlAttrs: { lang: "en", "data-theme": "dark" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "description", content: siteDescription },
    ],
    link: [{ rel: "icon", href: "/favicon.ico" }],
    script: [{ innerHTML: applyTheme }, { src: "/site.js", type: "module" }],
  },
});
