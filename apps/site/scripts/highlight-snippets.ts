import { codeToTokens } from "@pierre/highlights";
import { codeThemes } from "../site.ts";

const component = (framework: string) => `import { useGlobalHotKeys } from "@ez-kits/hot-keys-${framework}";

function Editor() {
  useGlobalHotKeys({
    hotKeys: {
      ctrl_k: () => openSearch(),
    },
  });
}`;

/** Code shown on the homepage. */
const snippets = {
  react: { lang: "tsx", code: component("react") },
  vue: {
    lang: "vue",
    code: `<script setup lang="ts">
import { useGlobalHotKeys } from "@ez-kits/hot-keys-vue";

useGlobalHotKeys({
  hotKeys: {
    ctrl_k: () => openSearch(),
  },
});
</script>`,
  },
  solid: { lang: "tsx", code: component("solid") },
};

const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** Highlights code while building, as the docs pages do. */
export async function createHighlighter() {
  const [light, dark] = await Promise.all(
    [codeThemes.light, codeThemes.dark].map(
      async (name) => (await import(`@pierre/highlights/themes/${name}`)).default,
    ),
  );
  return (code: string, lang: string, isHit = (_line: string) => false) =>
    codeToTokens(code, {
      lang,
      themes: { light, dark },
      defaultColor: "light",
      cssVariablePrefix: "--shiki-",
    })
      .tokens.map((line) => {
        const hit = isHit(line.map((token) => token.content).join(""));
        const spans = line.map((token) => {
          const style = Object.entries(token.htmlStyle ?? {})
            .map(([key, value]) => `${key}:${value}`)
            .join(";");
          return `<span style="${style}">${escape(token.content)}</span>`;
        });
        return `<span class="line${hit ? " highlighted" : ""}">${spans.join("")}</span>`;
      })
      .join("\n");
}
export type Highlight = Awaited<ReturnType<typeof createHighlighter>>;

export const highlightSnippets = (highlight: Highlight) =>
  Object.fromEntries(
    Object.entries(snippets).map(([framework, { lang, code }]) => [
      framework,
      { code, html: highlight(code, lang, (line) => line.includes("ctrl_k")) },
    ]),
  );
