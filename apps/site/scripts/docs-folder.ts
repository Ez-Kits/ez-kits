import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Library } from "../libraries.ts";

const site = fileURLToPath(new URL("..", import.meta.url));

/**
 * Docs that someone is working on, in a checkout of the library:
 *
 *   EZ_DOCS=sync=../sync/docs pnpm dev
 */
const [localSlug, localFolder] = process.env.EZ_DOCS?.split("=") ?? [];

/** Where a clone of the library's docs branch goes. Undefined when the docs are on this computer. */
export function cloneFolder({ slug, source }: Library): string | undefined {
  if (slug !== localSlug && source.type === "git") return join(site, ".cache", slug);
}

export function docsFolder(library: Library): string {
  const { slug, source } = library;
  if (slug === localSlug) return resolve(process.env.INIT_CWD ?? ".", localFolder!);
  return join(cloneFolder(library) ?? join(site, "../.."), source.path);
}
