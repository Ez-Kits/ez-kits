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
  checkDocs,
  type Docs,
  type DocsPage,
  type Framework,
  frameworkNames,
  hasDemo,
  loadDocs,
  pageSections,
  platformsOf,
  renderPage,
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

function sitePage(docs: Docs, page: DocsPage, slug: string, framework: Framework) {
  const { title, description } = page.frontmatter;
  const base = `/${slug}/${framework}`;
  const frontmatter = {
    title,
    description,
    library: slug,
    framework,
    page: page.path,
  };
  const lines = ["---"];
  for (const [key, value] of Object.entries(frontmatter))
    lines.push(`${key}: ${JSON.stringify(value)}`);
  lines.push("---", "", renderPage(page, { framework, base, target: "site" }));
  // apps/demos builds it from the code on this page. The frame keeps the
  // guide's CSS and keys apart from the site's own.
  if (hasDemo(docs, page))
    lines.push(
      "",
      "## Live demo",
      "",
      "This runs the code on this page.",
      "",
      `<iframe class="live-demo" title="Live demo: ${title.replaceAll('"', "&quot;")}" src="/demos${base}/${page.path}" loading="lazy"></iframe>`,
      "",
    );
  return lines.join("\n");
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

function agentPage(
  page: DocsPage,
  slug: string,
  framework: Framework,
  only: boolean,
) {
  const { title, description } = page.frontmatter;
  const base = `/${slug}/${framework}`;
  const body = renderPage(page, { framework, base, target: "markdown" });
  return `# ${title}\n\n${description}\n\n${only ? "" : `Framework: ${frameworkNames[framework]}\n\n`}${body}`;
}

const index = [`# Ez Kits\n\n> ${siteDescription}\n`];
const summary: Record<string, object> = {};
const homes: object[] = [];
const highlight = await createHighlighter();
const setups: Record<string, object> = {};
const redirects: [string, string][] = [];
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
  homes.push({
    slug,
    name: config.name,
    description: config.description,
    status: config.status,
    package: config.package,
    repository: config.repository,
    frameworks: config.frameworks,
    start: config.sidebar[0]!.pages[0],
    highlights: config.home.highlights,
  });

  setups[slug] = Object.fromEntries(
    config.frameworks.map((framework) => [framework, setupFiles(docs, framework)]),
  );

  // With one framework there is nothing to choose, so the pages do not name it.
  const only = config.frameworks.length === 1;
  const sidebars: Record<string, object[]> = {};
  for (const framework of config.frameworks) {
    const has = (path: string) =>
      pages.get(path)!.frameworks.includes(framework);
    const base = `/${slug}/${framework}`;
    index.push(`## ${ownName(config.name)}${only ? "" : ` for ${frameworkNames[framework]}`}\n`);

    sidebars[framework] = config.sidebar
      .map((group) => ({
        title: group.title,
        platforms: platformsOf(group, config.platforms),
        pages: group.pages.filter(has).map((path) => ({
          path,
          title: pages.get(path)!.frontmatter.sidebarTitle ?? pages.get(path)!.frontmatter.title,
        })),
      }))
      .filter((group) => group.pages.length > 0);

    // A page that two platforms share is in the sidebar twice.
    for (const path of new Set(config.sidebar.flatMap((group) => group.pages))) {
      if (!has(path)) continue;
      const page = pages.get(path)!;
      const { title, description } = page.frontmatter;
      await write(
        join(pagesDir, framework, `${path}.md`),
        sitePage(docs, page, slug, framework),
      );
      await write(
        join(publicDir, framework, `${path}.md`),
        agentPage(page, slug, framework, only),
      );
      const seo = docsSeo(about, only ? undefined : frameworkNames[framework], {
        path: `${base}/${path}`,
        title,
        description,
      });
      cards.push(seo.card);
      heads[`${base}/${path}`] = seo.head;
      index.push(`- [${title}](${siteUrl}${base}/${path}.md): ${description}`);
    }
    index.push("");

    const home = `${base}/${config.sidebar[0]!.pages[0]}`;
    redirects.push([base, home]);
    const old = `/${slug}/latest/docs/${framework}`;
    redirects.push([old, home]);
    for (const [from, to] of Object.entries(config.redirects))
      if (has(to)) redirects.push([`${old}/${from}`, `${base}/${to}`]);
    redirects.push([`${old}/*`, home]);
  }

  summary[slug] = {
    name: ownName(config.name),
    status: config.status,
    repository: config.repository,
    frameworks: config.frameworks,
    platforms: config.platforms ?? [],
    sidebars,
  };
}

const generated = join(site, "generated");
await write(join(site, "public/llms.txt"), index.join("\n"));
await write(join(generated, "libraries.json"), JSON.stringify(summary));
await write(join(generated, "homes.json"), JSON.stringify(homes));
await write(join(generated, "setups.json"), JSON.stringify(setups));
await write(join(generated, "heads.json"), JSON.stringify(heads));
await write(join(generated, "cards.json"), JSON.stringify(cards));
await write(join(generated, "redirects.json"), JSON.stringify(redirects));
await write(
  join(generated, "snippets.json"),
  JSON.stringify(highlightSnippets(highlight)),
);
console.log(`Synced ${libraries.length} library, ${redirects.length} redirects.`);
