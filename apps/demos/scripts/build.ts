/**
 * Builds the live demo of every guide, from the code in the guide itself.
 * The site shows each one in a frame at the end of its page.
 *
 *   node scripts/build.ts                 every library
 *   node scripts/build.ts hot-keys        one library
 */
import { existsSync } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { transformAsync } from "@babel/core";
import { transform as compileSolid } from "@solidjs/compiler";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import vue from "@vitejs/plugin-vue";
import { hasDemo, loadDocs } from "@ez-kits/docs-kit";
import { build, type Plugin } from "vite";
import { libraries } from "../../site/libraries.ts";
import { docsFolder } from "../../site/scripts/docs-folder.ts";
import { type DemoPage, publicPath, showUnreleased, unreleasedPackages, writePage } from "./write-pages.ts";

const home = fileURLToPath(new URL("..", import.meta.url));
const site = join(home, "../site");
const chosen = process.argv.slice(2);

const pages: DemoPage[] = [];
/** Modules that a browser does not have, and what stands in for them. */
const standIns = new Map<string, string>();

/** Solid 2 has another compiler than Solid 1. Each library says which one its demos use. */
const solid2 = new Set<string>();
for (const { slug } of libraries) {
  const manifest = JSON.parse(await readFile(join(home, "libraries", slug, "package.json"), "utf8"));
  if (/^\D*2/.test(manifest.dependencies?.["solid-js"] ?? "")) solid2.add(slug);
}

for (const library of libraries) {
  const { slug } = library;
  if (chosen.length > 0 && !chosen.includes(slug)) continue;
  // pnpm sync has already fetched and checked the docs.
  const folder = docsFolder(library);
  const { docs } = await loadDocs(folder);
  if (!docs) throw new Error(`Cannot read the docs of ${slug}.`);
  const out = join(home, "libraries", slug, "generated");
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await cp(join(home, "runtime/mount"), join(out, "_mount"), { recursive: true });

  const own = join(folder, "demos");
  if (!existsSync(own)) continue;
  for (const entry of await readdir(own, { withFileTypes: true }))
    if (entry.isFile()) await cp(join(own, entry.name), join(out, "_docs", entry.name));
  if (existsSync(join(own, "stand-ins"))) {
    const to = join(out, "_docs/stand-ins");
    await cp(join(own, "stand-ins"), to, { recursive: true });
    for (const entry of await readdir(to, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = join(entry.parentPath, entry.name);
      // A file name cannot hold a colon everywhere: cloudflare__workers.ts.
      const name = relative(to, file).replaceAll("\\", "/").replace(/\.ts$/, "").replace("__", ":");
      standIns.set(name, file);
    }
  }

  for (const page of docs.pages.values()) {
    if (!hasDemo(docs, page)) continue;
    for (const framework of page.frameworks)
      pages.push(
        await writePage(
          docs,
          slug,
          page,
          framework,
          out,
          framework === "solid" && solid2.has(slug) ? "solid-2" : framework,
        ),
      );
  }
}

// A preview of new docs has the released packages only. It shows the page, and says what is missing.
if (process.env.WORKERS_CI && process.env.EZ_DOCS)
  for (const page of pages) {
    const missing = await unreleasedPackages(page, join(home, "libraries", page.library));
    if (missing.length === 0) continue;
    await showUnreleased(page, missing);
    console.log(`${page.library} ${page.page} (${page.framework}), no demo without ${missing.join(", ")}`);
  }

/** React's JSX needs nothing, but Solid compiles its own. */
const solid: Plugin = {
  name: "solid",
  enforce: "pre",
  async transform(code, id) {
    if (!/\/solid\/.*\.tsx$|\bsolid(-2)?\.tsx$/.test(id)) return;
    if (solid2.has(/\/libraries\/([^/]+)\//.exec(id)?.[1] ?? "")) {
      // Vite takes the types out.
      const { code: compiled } = compileSolid(code, { filename: id });
      return { code: compiled, map: null };
    }
    const result = await transformAsync(code, {
      cwd: home,
      filename: id,
      babelrc: false,
      configFile: false,
      presets: ["babel-preset-solid", "@babel/preset-typescript"],
      sourceMaps: false,
    });
    return { code: result!.code!, map: null, moduleType: "js" };
  },
};

const used = new Set<string>();
const files: Plugin = {
  name: "ez-demos",
  enforce: "pre",
  async resolveId(id, from) {
    if (id === "ez-demo") return join(home, "runtime/stage.ts");
    if (id.startsWith("~/")) {
      // What the demos of one library share, next to their folders.
      const library = /^.*\/libraries\/[^/]+\/generated\//.exec(from ?? "")![0];
      return this.resolve(join(library, "_docs", id.slice(2)), from, { skipSelf: true });
    }
    const file = standIns.get(id);
    // Another copy of the name, such as a type, still means the stand-in.
    if (file && from !== file) return file;
  },
  moduleParsed({ id }) {
    used.add(id.split("?")[0]!);
  },
};

const outDir = join(site, "public");
const stale = chosen.length > 0 ? chosen.map((slug) => `demos/${slug}`) : ["demos", "assets/demos"];
for (const old of stale) await rm(join(outDir, old), { recursive: true, force: true });

const result = await build({
  configFile: false,
  root: home,
  logLevel: "warn",
  publicDir: false,
  resolve: { extensions: [".ts", ".tsx", ".vue", ".svelte", ".mjs", ".js", ".json"] },
  plugins: [files, solid, vue(), svelte({ configFile: false })],
  define: { "process.env.NODE_ENV": '"production"' },
  worker: { format: "es", plugins: () => [files] },
  build: {
    outDir,
    emptyOutDir: false,
    target: "es2024",
    assetsDir: "assets/demos",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: Object.fromEntries(pages.map((page) => [publicPath(page).slice(1).replaceAll("/", "-"), page.entry])),
    },
  },
});

const output = [result].flat().flatMap((item) => ("output" in item ? item.output : []));
for (const page of pages) {
  const chunk = output.find(
    (item) => item.type === "chunk" && item.isEntry && item.facadeModuleId === page.entry,
  );
  if (chunk?.type !== "chunk") throw new Error(`${page.page} was not built.`);
  const css = new Set<string>();
  const seen = new Set<string>();
  const visit = (name: string) => {
    if (seen.has(name)) return;
    seen.add(name);
    const item = output.find((other) => other.fileName === name);
    if (item?.type !== "chunk") return;
    for (const file of item.viteMetadata?.importedCss ?? []) css.add(file);
    item.imports.forEach(visit);
  };
  visit(chunk.fileName);
  const file = join(outDir, `${publicPath(page)}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(
    file,
    `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex">
<title>Live demo: ${page.title}</title>
<script>try{const t=localStorage.getItem("ez-theme");if(t)document.documentElement.dataset.theme=t}catch{}</script>
${[...css].map((name) => `<link rel="stylesheet" href="/${name}">`).join("\n")}
<script type="module" src="/${chunk.fileName}"></script>
</head>
<body></body>
</html>
`,
  );
}

// Says which code of a guide no demo runs, so that nobody assumes it was tried.
for (const page of pages) {
  const missed: string[] = [];
  for (const entry of await readdir(page.dir, { recursive: true, withFileTypes: true })) {
    const file = join(entry.parentPath, entry.name);
    const section = relative(page.dir, file).split(/[\\/]/)[0]!;
    if (!entry.isFile() || !/\.(tsx?|vue|svelte)$/.test(file) || used.has(file)) continue;
    if (section.startsWith("_") || dirname(file) === page.dir) continue;
    const [, from] = /^\/\/ (\S+):\d+\n/.exec(await readFile(file, "utf8")) ?? [];
    if (from === `${page.page}.md`)
      missed.push(relative(page.dir, file));
  }
  if (missed.length > 0)
    console.log(`${page.library} ${page.page} (${page.framework}), not run: ${missed.join(", ")}`);
}
console.log(`Built ${pages.length} live demos.`);
