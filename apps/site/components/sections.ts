import type { Framework } from "@ez-kits/docs-kit/schema";

export interface SidebarPage {
  path: string;
  title: string;
}
export interface SidebarGroup {
  title: string;
  /** Whether it is for some platforms only. */
  own: boolean;
  pages: SidebarPage[];
}
/** The docs for one platform and framework. Most libraries have no platforms. */
export interface Section {
  platform?: string;
  framework?: Framework;
  /** Every framework of the platform, or else of the library. */
  frameworks: Framework[];
  sidebar: SidebarGroup[];
}

const pagesOf = (sidebar: SidebarGroup[]) => sidebar.flatMap((group) => group.pages);

export function aroundPage(sidebar: SidebarGroup[], page: string | undefined) {
  const order = pagesOf(sidebar);
  const at = order.findIndex(({ path }) => path === page);
  return at < 0 ? {} : { previous: order[at - 1], next: order[at + 1] };
}

const lastPart = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/**
 * Where a switcher goes: to this page, to the page of the same name, such as
 * accounts for guides/accounts, or to the first page that is about the platform.
 */
export function placeIn(sidebar: SidebarGroup[], page: string) {
  const theirs = pagesOf(sidebar);
  const same =
    theirs.find(({ path }) => path === page) ??
    theirs.find(({ path }) => lastPart(path) === lastPart(page)) ??
    pagesOf(sidebar.filter((group) => group.own))[0];
  return (same ?? theirs[0]!).path;
}
