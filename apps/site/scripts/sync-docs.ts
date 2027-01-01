/**
 * Reads the docs of every library, checks them, and writes the pages that the
 * site build renders. Nothing this script writes is committed.
 */
import { execFile } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  addressOf,
  checkDocs,
  type Docs,
  type DocsPage,
  findPage,
  type Framework,
  frameworkNames,
  hasDemo,
  loadDocs,
  pageSections,
  renderPage,
  sidebarOf,
  type Variant,
  variantsOf,
} from "@ez-kits/docs-kit";
import { type Library, libraries } from "../libraries.ts";
import { type Card, docsSeo, librarySeo, libraryTitle, siteSeo } from "../seo.ts";
import { ownName, siteDescription, siteUrl } from "../site.ts";
import { cloneFolder, docsFolder } from "./docs-folder.ts";
import { createHighlighter, highlightSnippets } from "./highlight-snippets.ts";

const site = fileURLToPath(new URL("..", import.meta.url));
const root = join(site, "../..");
const run = promisify(execFile);

async function write(path: string, text: string) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

async function fetchDocs(library: Library): Promise<string> {
  const clone = cloneFolder(library);
  if (clone && library.source.type === "git") {
    await rm(clone, { recursive: true, force: true });
    await run("git", [
      ...["clone", "--quiet", "--depth", "1"],
      ...["--branch", library.source.branch, "--", library.source.repository, clone],
    ]);
  }
  return docsFolder(library);
}

async function readLibrary(library: Library): Promise<Docs> {
  const dir = await fetchDocs(library);
  const problems = await checkDocs(dir);
  const { docs } = await loadDocs(dir);
  if (!docs || problems.length > 0)
    throw new Error(
      `The ${library.slug} docs have problems:\n${problems
        .map(({ file, line, message }) => `  ${file}:${line}  ${message}`)
        .join("\n")}`,
    );
  return docs;
}

/** Where a page is for the readers of a variant, or for those of the platform that has it. */
function urlOf(docs: Docs, slug: string, variant: Variant, path: string) {
  const theirs = findPage(docs, variant, path)!;
  return `/${slug}/${theirs.path}/${addressOf(path, theirs)}`;
}

function siteBody(docs: Docs, page: DocsPage, slug: string, { framework }: Variant, link: (path: string) => string) {
  const body = renderPage(page, { framework, link, target: "site" });
  // apps/demos builds it from the code on this page, once for each framework.
  // The frame keeps the guide's CSS and keys apart from the site's own.
  const shown = framework ?? page.frameworks[0];
  if (!shown || !hasDemo(docs, page)) return body;
  return [
    body,
    "## Live demo",
    "",
    "This runs the code on this page.",
    "",
    `<iframe class="live-demo" title="Live demo: ${page.frontmatter.title.replaceAll('"', "&quot;")}" src="/demos/${slug}/${shown}/${page.path}" loading="lazy"></iframe>`,
    "",
  ].join("\n");
}

function sitePage(page: DocsPage, slug: string, variant: Variant, body: string) {
  const { title, description } = page.frontmatter;
  const frontmatter = {
    title,
    description,
    library: slug,
    variant: variant.path,
    page: addressOf(page.path, variant),
  };
  const lines = ["---"];
  for (const [key, value] of Object.entries(frontmatter))
    lines.push(`${key}: ${JSON.stringify(value)}`);
  return [...lines, "---", "", body].join("\n");
}

/** The library's home page. The component reads the rest from homes.json. */
function homePage(slug: string, title: string, description: string) {
  return `<script>
import LibraryHome from "../components/LibraryHome.vue" with { island: "idle" };
</script>

---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(description)}
library: ${slug}
---

<LibraryHome slug="${slug}" />
`;
}

/**
 * The files that a reader writes to set the library up, for its home page. They
 * come from the installation page, or from the quick start if that has none.
 */
function setupFiles({ pages }: Docs, framework: Framework) {
  for (const path of ["getting-started/installation", "getting-started/quick-start"]) {
    const page = pages.get(path);
    if (!page?.frameworks.includes(framework)) continue;
    const files = pageSections(page, framework)
      .flatMap(({ blocks }) => blocks)
      // A file that comes up again is another way to do it, or a later step.
      .filter(({ file }, index, all) => file && all.findIndex((other) => other.file === file) === index)
      .map(({ file, code, language }) => ({ name: file!, code, html: highlight(code, language) }));
    if (files.length > 0) return { page: path, files };
  }
}

function agentPage(page: DocsPage, variant: Variant, named: boolean, link: (path: string) => string) {
  const { title, description } = page.frontmatter;
  const { platform, framework } = variant;
  const reader = [
    platform && `Platform: ${platform.name}`,
    named && `Framework: ${frameworkNames[framework!]}`,
  ].filter(Boolean);
  const body = renderPage(page, { framework, link, target: "markdown" });
  return [`# ${title}`, description, ...reader, body].join("\n\n");
}

const index = [`# Ez Kits\n\n> ${siteDescription}\n`];
const summary: Record<string, object> = {};
const homes: object[] = [];
const highlight = await createHighlighter();
const setups: Record<string, object> = {};
const redirects: [string, string][] = [];
/** Pages that say the same as another one, which is the one for search engines. */
const copies: Record<string, string> = {};
const { card, head } = siteSeo();
const cards: Card[] = [card];
const heads: Record<string, object> = {
  "/": head,
  "/404": {
    title: "No page here | Ez Kits",
    meta: [{ name: "robots", content: "noindex" }],
  },
};

for (const library of libraries) {
  const { slug } = library;
  const docs = await readLibrary(library);
  const { config, pages } = docs;
  const pagesDir = join(site, "pages", slug);
  const publicDir = join(site, "public", slug);
  await rm(pagesDir, { recursive: true, force: true });
  await rm(publicDir, { recursive: true, force: true });

  const about = { slug, ...config, headline: config.home.headline };
  const seo = librarySeo(about);
  cards.push(seo.card);
  heads[`/${slug}`] = { ...seo.head, titleTemplate: "" };
  await write(
    join(site, "pages", `${slug}.md`),
    homePage(slug, libraryTitle(about), config.description),
  );
  const variants = variantsOf(config);
  const first = variants[0]!;
  // The library's home page is about the first platform.
  const firstFrameworks = config.platforms?.[0]!.frameworks ?? config.frameworks;
  homes.push({
    slug,
    name: config.name,
    description: config.description,
    status: config.status,
    package: config.package,
    repository: config.repository,
    frameworks: firstFrameworks,
    /** The framework comes after this. */
    root: `/${slug}${first.platform ? `/${first.platform.id}` : ""}`,
    start: addressOf(config.sidebar[0]!.pages[0]!, first),
    highlights: config.home.highlights.map((item) => ({ ...item, page: addressOf(item.page, first) })),
  });

  setups[slug] = Object.fromEntries(
    firstFrameworks.map((framework) => [framework, setupFiles(docs, framework)]),
  );

  const sections: Record<string, object> = {};
  const originals = new Map<string, string>();
  for (const variant of variants) {
    const { platform, framework } = variant;
    const siblings = variants.filter((other) => other.platform?.id === platform?.id);
    // With one framework there is nothing to choose, so the pages do not name it.
    const named = framework !== undefined && siblings.length > 1;
    const label = [named && frameworkNames[framework], platform?.name].filter(Boolean).join(" on ");
    const base = `/${slug}/${variant.path}`;
    const sidebar = sidebarOf(docs, variant);
    index.push(`## ${ownName(config.name)}${label && ` for ${label}`}\n`);

    sections[variant.path] = {
      platform: platform?.id,
      framework,
      frameworks: siblings.flatMap((other) => other.framework ?? []),
      sidebar: sidebar.map((group) => ({
        title: group.title,
        own: group.platforms !== undefined,
        pages: group.pages.map((path) => ({
          path: addressOf(path, variant),
          title: pages.get(path)!.frontmatter.sidebarTitle ?? pages.get(path)!.frontmatter.title,
        })),
      })),
    };

    const link = (path: string) => urlOf(docs, slug, variant, path);
    for (const path of sidebar.flatMap((group) => group.pages)) {
      const page = pages.get(path)!;
      const { title, description } = page.frontmatter;
      const address = addressOf(path, variant);
      const url = `${base}/${address}`;
      const body = siteBody(docs, page, slug, variant, link);
      await write(join(pagesDir, variant.path, `${address}.md`), sitePage(page, slug, variant, body));
      await write(join(publicDir, variant.path, `${address}.md`), agentPage(page, variant, named, link));

      // Platforms share pages. Only the links differ then.
      let original = url;
      if (platform) {
        const text = `${path}\n${siteBody(docs, page, slug, variant, (target) => target)}`;
        original = originals.get(text) ?? url;
        if (original === url) originals.set(text, url);
        else copies[url] = original;
      }
      const seo = docsSeo(about, original === url && label ? label : undefined, { path: original, title, description });
      if (original === url) cards.push(seo.card);
      heads[url] = seo.head;
      index.push(`- [${title}](${siteUrl}${url}.md): ${description}`);
    }
    index.push("");

    const home = `${base}/${addressOf(sidebar[0]!.pages[0]!, variant)}`;
    redirects.push([base, home]);
    if (platform && framework && variant === siblings[0]) redirects.push([`/${slug}/${platform.id}`, home]);
  }

  // The addresses before the library had platforms, and before this site.
  for (const framework of config.frameworks) {
    const variant = variants.find((other) => other.framework === framework)!;
    const home = `/${slug}/${variant.path}/${addressOf(sidebarOf(docs, variant)[0]!.pages[0]!, variant)}`;
    const earlier = `/${slug}/${framework}`;
    const old = `/${slug}/latest/docs/${framework}`;
    redirects.push([old, home]);
    for (const [from, to] of Object.entries(config.redirects)) {
      if (!findPage(docs, variant, to)) continue;
      const url = urlOf(docs, slug, variant, to);
      redirects.push([`${old}/${from}`, url]);
      if (!pages.has(from)) redirects.push([`${earlier}/${from}`, url], [`${earlier}/${from}.md`, `${url}.md`]);
    }
    redirects.push([`${old}/*`, home]);
    if (!config.platforms) continue;
    redirects.push([earlier, home]);
    for (const path of pages.keys()) {
      if (!findPage(docs, variant, path)) continue;
      const url = urlOf(docs, slug, variant, path);
      redirects.push([`${earlier}/${path}`, url], [`${earlier}/${path}.md`, `${url}.md`]);
    }
  }

  summary[slug] = {
    name: ownName(config.name),
    status: config.status,
    repository: config.repository,
    platforms: config.platforms?.map(({ id, name }) => ({ id, name })) ?? [],
    sections,
  };
}

const generated = join(site, "generated");
await write(join(site, "public/llms.txt"), index.join("\n"));
await write(join(generated, "libraries.json"), JSON.stringify(summary));
await write(join(generated, "homes.json"), JSON.stringify(homes));
await write(join(generated, "setups.json"), JSON.stringify(setups));
await write(join(generated, "heads.json"), JSON.stringify(heads));
await write(join(generated, "cards.json"), JSON.stringify(cards));
await write(join(generated, "copies.json"), JSON.stringify(copies));
await write(join(generated, "redirects.json"), JSON.stringify(redirects));
await write(
  join(generated, "snippets.json"),
  JSON.stringify(highlightSnippets(highlight)),
);
console.log(`Synced ${libraries.length} library, ${redirects.length} redirects.`);
