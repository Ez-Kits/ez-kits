import { defineConfig } from "void/config";
import { siteTitle } from "./seo.ts";
import { siteDescription } from "./site.ts";

// Runs before the first paint, so the page never flashes the other theme, or the
// other system's keys in the search box.
const beforePaint = `if(/Mac|iPhone|iPad/.test(navigator.platform))document.documentElement.dataset.mac="";try{const t=localStorage.getItem("ez-theme");if(t)document.documentElement.dataset.theme=t}catch{}`
  // The sky is the largest thing on the first screen, and its picture is named
  // only in the stylesheet. Asking for it here shows it sooner.
  + `;{const l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.href=document.documentElement.dataset.theme==="light"?"/galaxy-light.webp":"/galaxy.webp";document.head.append(l)}`;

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
    script: [{ innerHTML: beforePaint }, { src: "/site.js", type: "module" }],
  },
});
