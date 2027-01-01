import type { Docs } from "./load.ts";
import { type DocsConfig, type Framework, platformsOf } from "./schema.ts";

/** One set of pages on the site: a platform, a framework, or both. */
export interface Variant {
  /** Where its pages are, below the library: react, web/react or ios. */
  path: string;
  platform?: { id: string; name: string };
  /** Undefined on a platform whose code is the same for every reader. */
  framework?: Framework;
}

export function variantsOf(config: DocsConfig): Variant[] {
  if (!config.platforms)
    return config.frameworks.map((framework) => ({ path: framework, framework }));
  return config.platforms.flatMap(({ id, name, frameworks }): Variant[] => {
    const platform = { id, name };
    return frameworks
      ? frameworks.map((framework) => ({ path: `${id}/${framework}`, platform, framework }))
      : [{ path: id, platform }];
  });
}

/** The sidebar of a variant, with the pages that it has. */
export const sidebarOf = ({ config, pages }: Docs, { platform, framework }: Variant) =>
  config.sidebar
    .filter((group) => !platform || platformsOf(group, config.platforms).includes(platform.id))
    .map((group) => ({
      ...group,
      pages: group.pages.filter((path) => {
        const page = pages.get(path);
        return page && (!framework || page.frameworks.includes(framework));
      }),
    }))
    .filter((group) => group.pages.length > 0);

const hasPage = (docs: Docs, variant: Variant, path: string) =>
  sidebarOf(docs, variant).some((group) => group.pages.includes(path));

/** A platform's own folder is not in the address twice: ios/accounts is at /ios/accounts. */
export const addressOf = (path: string, { platform }: Variant) =>
  platform && path.startsWith(`${platform.id}/`) ? path.slice(platform.id.length + 1) : path;

/**
 * Where a link to a page goes for the readers of a variant: to their own page, or
 * to the platform that has it. Undefined when only another framework has it.
 */
export function findPage(docs: Docs, from: Variant, path: string): Variant | undefined {
  if (hasPage(docs, from, path)) return from;
  const others = variantsOf(docs.config).filter((variant) => hasPage(docs, variant, path));
  if (others.some(({ platform }) => platform?.id === from.platform?.id)) return;
  return others.find(({ framework }) => framework === from.framework) ?? others[0];
}
