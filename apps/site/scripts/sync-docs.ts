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
  loadDocs,
  renderPage,
} from "@ez-kits/docs-kit";
import { demos } from "../demos.ts";
import { type DocsSource, type Library, libraries } from "../libraries.ts";
import { type Card, docsSeo, librarySeo, libraryTitle, siteSeo } from "../seo.ts";
import { ownName, siteDescription, siteUrl } from "../site.ts";
import { highlightSnippets } from "./highlight-snippets.ts";

const site = fileURLToPath(new URL("..", import.meta.url));
const root = join(site, "../..");
const run = promisify(execFile);

async function write(path: string, text: string) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

async function fetchDocs(slug: string, source: DocsSource): Promise<string> {
  if (source.type === "path") return join(root, source.path);
  const dir = join(site, ".cache", slug);
  await rm(dir, { recursive: true, force: true });
  await run("git", [
    ...["clone", "--quiet", "--depth", "1"],
    ...["--branch", source.branch, "--", source.repository, dir],
  ]);
  return join(dir, source.path);
}

async function readLibrary({ slug, source }: Library): Promise<Docs> {
  const dir = await fetchDocs(slug, source);
  const problems = await checkDocs(dir);
  const { docs } = await loadDocs(dir);
  for (const page of docs?.pages.values() ?? [])
    if (page.frontmatter.demo && !demos[page.frontmatter.demo])
      problems.push({
        file: page.file,
        line: 1,
        message: `The site has no demo named ${page.frontmatter.demo}.`,
      });
  if (!docs || problems.length > 0)
    throw new Error(
      `The ${slug} docs have problems:\n${problems
        .map(({ file, line, message }) => `  ${file}:${line}  ${message}`)
        .join("\n")}`,
    );
  return docs;
}

function sitePage(page: DocsPage, slug: string, framework: Framework) {
  const { title, description, demo } = page.frontmatter;
  const base = `/${slug}/${framework}`;
  const frontmatter = {
    title,
    description,
    library: slug,
    framework,
    page: page.path,
  };
  const lines: string[] = [];
  // Void needs this script before the frontmatter, and does not resolve the
  // "@" alias for islands.
  const up = "../".repeat(page.path.split("/").length + 2);
  if (demo)
    lines.push(
      "<script>",
      `import Demo from "${up}components/${demos[demo]}.vue" with { island: "visible" };`,
      "</script>",
      "",
    );
  lines.push("---");
  for (const [key, value] of Object.entries(frontmatter))
    lines.push(`${key}: ${JSON.stringify(value)}`);
  lines.push("---", "");
  if (demo) lines.push("<Demo />", "");
  lines.push(renderPage(page, { framework, base, target: "site" }));
  return lines.join("\n");
}

/** The library's home page. The component reads the rest from homes.json. */
function homePage(slug: string, title: string, description: string) {
  return `<script>
import LibraryHome from "../components/LibraryHome.vue" with { island: "load" };
</script>

---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(description)}
library: ${slug}
---

<LibraryHome slug="${slug}" />
`;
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
  const { config, pages } = await readLibrary(library);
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
        pages: group.pages.filter(has).map((path) => ({
          path,
          title: pages.get(path)!.frontmatter.title,
        })),
      }))
      .filter((group) => group.pages.length > 0);

    for (const path of config.sidebar.flatMap((group) => group.pages)) {
      if (!has(path)) continue;
      const page = pages.get(path)!;
      const { title, description } = page.frontmatter;
      await write(
        join(pagesDir, framework, `${path}.md`),
        sitePage(page, slug, framework),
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
    sidebars,
  };
}

const generated = join(site, "generated");
await write(join(site, "public/llms.txt"), index.join("\n"));
await write(join(generated, "libraries.json"), JSON.stringify(summary));
await write(join(generated, "homes.json"), JSON.stringify(homes));
await write(join(generated, "heads.json"), JSON.stringify(heads));
await write(join(generated, "cards.json"), JSON.stringify(cards));
await write(join(generated, "redirects.json"), JSON.stringify(redirects));
await write(
  join(generated, "snippets.json"),
  JSON.stringify(await highlightSnippets()),
);
console.log(`Synced ${libraries.length} library, ${redirects.length} redirects.`);
