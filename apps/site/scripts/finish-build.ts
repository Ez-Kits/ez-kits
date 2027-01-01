/** Adds redirects, the sitemap, share images and the search index, then checks every page. */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { close, createIndex } from "pagefind";
import type { Card } from "../seo.ts";
import { siteUrl } from "../site.ts";
import { drawShareImages } from "./share-images.ts";

const site = fileURLToPath(new URL("..", import.meta.url));
const out = join(site, "dist/client");
const redirects: [string, string][] = JSON.parse(
  await readFile(join(site, "generated/redirects.json"), "utf8"),
);

/** Pages that name another one as the original, for search engines. */
const copies: Record<string, string> = JSON.parse(
  await readFile(join(site, "generated/copies.json"), "utf8"),
);

// Cloudflare allows 2,000 exact redirects and 100 with a wildcard. It counts
// every line after the first wildcard as one, so the wildcards go last.
const exact = redirects.filter(([from]) => !from.includes("*"));
const wildcards = redirects.filter(([from]) => from.includes("*"));
if (exact.length > 2000 || wildcards.length > 100)
  throw new Error(
    `Too many redirects for Cloudflare: ${exact.length} exact, ${wildcards.length} with a wildcard.`,
  );
await writeFile(
  join(out, "_redirects"),
  `${[...exact, ...wildcards].map(([from, to]) => `${from} ${to} 301`).join("\n")}\n`,
);

await writeFile(
  join(out, "_headers"),
  // The plain copies are for agents. Search results should show the real pages.
  `/*.md
  X-Robots-Tag: noindex
# Names in this folder change with the content. Without this, the browser asks
# for the fonts again on every page, and the text flashes until they arrive.
/assets/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
# The sky is kept as long. Give a picture a new name when you change it.
${["/galaxy.avif", "/galaxy-light.avif"]
  .map((path) => `${path}\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n`)
  .join("")}`,
);

const cards: Card[] = JSON.parse(
  await readFile(join(site, "generated/cards.json"), "utf8"),
);
await drawShareImages(cards, out);

const files = (await readdir(out, { recursive: true })).map((file) =>
  file.replaceAll("\\", "/"),
);
// The live demos are parts of a page, not pages of their own.
const demos = files.filter((file) => /^demos\/.*\.html$/.test(file));
const html = files.filter((file) => file.endsWith(".html") && !demos.includes(file));
const urls = html
  .filter((file) => file !== "404.html")
  .map((file) => `/${file.replace(/(^|\/)index\.html$|\.html$/, "")}`)
  .sort();

await writeFile(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .filter((url) => !copies[url])
    .map((url) => `  <url><loc>${siteUrl}${url}</loc></url>`)
    .join("\n")}\n</urlset>\n`,
);
await writeFile(
  join(out, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
);

// The browser finds fonts late, in the stylesheet, so name the ones that every
// page shows first at the top. The rest can wait: on a phone, each font here
// holds back the first paint. Code can, since its stand-in is as wide.
const fonts = files.filter((file) =>
  /^assets\/archivo-(display|latin-wght-normal)-.{8}\.woff2$/.test(file),
);
if (fonts.length !== 2) throw new Error(`Expected 2 fonts to preload, found ${fonts}`);
const preloads = fonts
  .map((file) => `<link rel="preload" href="/${file}" as="font" type="font/woff2" crossorigin>`)
  .join("");

/**
 * The page is complete without its components' code, so that waits until all the
 * page shows has arrived. On a phone it would share the line with the sky.
 */
function startLate(text: string) {
  const start = /<script type="module" src="(\/assets\/islands-client-[^"]+)"><\/script>/;
  const entry = text.match(start)?.[1];
  if (!entry) return text;
  const early = /<link rel="modulepreload" href="([^"]+)">\n?/g;
  const parts = [...text.matchAll(early)].map((match) => match[1]!);
  const script = `addEventListener("load",()=>{for(const href of ${JSON.stringify(parts)})document.head.append(Object.assign(document.createElement("link"),{rel:"modulepreload",href}));import("${entry}")})`;
  return text.replace(early, "").replace(start, () => `<script>${script}</script>`);
}
await Promise.all(
  html.map(async (file) => {
    const text = await readFile(join(out, file), "utf8");
    // Void goes on when a page's code throws, and leaves the page empty.
    if (!text.includes("<h1")) throw new Error(`${file} has no title. Its code may have failed: open it with pnpm dev.`);
    await writeFile(join(out, file), startLate(text.replace("<title>", `${preloads}<title>`)));
  }),
);

const waiting = await readFile(join(out, "index.html"), "utf8");
if (!waiting.includes('addEventListener("load"') || waiting.includes('rel="modulepreload" href'))
  throw new Error("The home page does not hold its components' code back. Did Void change its tags?");

const { index } = await createIndex();
if (!index) throw new Error("Could not start the search index.");
const { errors, page_count } = await index.addDirectory({ path: out });
if (errors.length > 0) throw new Error(errors.join("\n"));
await index.writeFiles({ outputPath: join(out, "pagefind") });
await close();

// Every link on the built pages has to reach a file, a redirect or a heading.
const ids = new Map<string, Set<string>>();
const pages = new Map<string, string>();
for (const file of html) {
  const text = await readFile(join(out, file), "utf8");
  const url = `/${file.replace(/(^|\/)index\.html$|\.html$/, "")}`;
  pages.set(url, text);
  ids.set(url, new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!)));
}
const known = new Set([
  ...urls,
  ...files.map((file) => `/${file}`),
  ...demos.map((file) => `/${file.slice(0, -5)}`),
  ...redirects.map(([from]) => from),
]);
const broken: string[] = [];
for (const [url, text] of pages) {
  for (const [, target] of text.matchAll(/\s(?:href|src)="([/#][^"]*)"/g)) {
    const [path, hash] = target!
      .replaceAll("&amp;", "&")
      .replaceAll("&#39;", "'")
      .split("#");
    const to = path || url;
    if (!known.has(to) && to !== "/404") broken.push(`${url} -> ${target}`);
    else if (hash && ids.has(to) && !ids.get(to)!.has(hash))
      broken.push(`${url} -> ${target}`);
  }
}

// Search engines and social apps need the same from every page.
for (const url of urls) {
  const text = pages.get(url)!;
  const one = (pattern: RegExp) => text.match(pattern)?.[1];
  const title = one(/<title>([^<]+)<\/title>/);
  const image = one(/property="og:image" content="([^"]+)"/);
  const canonical = one(/rel="canonical" href="([^"]+)"/);
  const data = one(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  if (canonical !== siteUrl + (copies[url] ?? url)) broken.push(`${url}: canonical ${canonical}`);
  if (!image || !known.has(image.replace(siteUrl, "")))
    broken.push(`${url}: no share image`);
  if (!title || !/name="description" content="[^"]/.test(text))
    broken.push(`${url}: no title or description`);
  if (!data || !JSON.parse(data)["@graph"]) broken.push(`${url}: no structured data`);
}
if (broken.length > 0)
  throw new Error(`Broken links or tags:\n${[...new Set(broken)].join("\n")}`);

console.log(
  `Finished ${urls.length} pages: ${page_count - demos.length} in the search index, all links work.`,
);
