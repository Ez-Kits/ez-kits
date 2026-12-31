/** For libraries whose docs differ by platform. The others have an empty list of platforms. */
export interface SidebarPage {
  path: string;
  title: string;
}
export interface SidebarGroup {
  title: string;
  /** Empty when the library has no platforms. */
  platforms: string[];
  pages: SidebarPage[];
}
interface Steps {
  platforms: string[];
  previous?: SidebarPage;
  next?: SidebarPage;
}

const lastPart = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** What a page looks like for each platform. */
export function platformView(all: { id: string }[], sidebar: SidebarGroup[], page: string) {
  const has = (list: SidebarPage[]) => list.some(({ path }) => path === page);
  /** The platforms that have this page, in the order of the switcher. */
  const own = all
    .map(({ id }) => id)
    .filter((id) => sidebar.some((group) => group.platforms.includes(id) && has(group.pages)));

  /** The pages around this one, once for the platforms that agree on them. */
  const steps: Steps[] = [];
  for (const id of own.length > 0 ? own : [undefined]) {
    const order = sidebar
      .filter((group) => !id || group.platforms.includes(id))
      .flatMap((group) => group.pages);
    const at = order.findIndex(({ path }) => path === page);
    const [previous, next] = [order[at - 1], order[at + 1]];
    const same = steps.find((step) => step.previous?.path === previous?.path && step.next?.path === next?.path);
    if (same) same.platforms.push(id!);
    else steps.push({ platforms: id ? [id] : [], previous, next });
  }

  /**
   * Where the switcher goes: to this page, to the page of the same name, such as
   * ios/accounts for android/accounts, or to the platform's first own page.
   */
  const places: Record<string, string> = {};
  for (const { id } of all) {
    const groups = sidebar.filter((group) => group.platforms.includes(id));
    const theirs = groups.flatMap((group) => group.pages);
    const special = groups.filter((group) => group.platforms.length < all.length);
    places[id] = has(theirs)
      ? page
      : (theirs.find(({ path }) => lastPart(path) === lastPart(page)) ?? special[0]!.pages[0]!).path;
  }
  return { own, steps, places };
}

/**
 * Shows the parts of the reader's platform, before the browser paints them. On a
 * page that this platform does not have, it takes the page's own. site.js calls
 * it again for the rest of the page, and when the reader switches.
 */
export const platformScript = `{
const box = document.querySelector("[data-own-platforms]");
const own = box.dataset.ownPlatforms.split(" ");
window.showPlatform = (id) => {
  box.dataset.platform = id;
  for (const part of box.querySelectorAll("[data-platforms]")) part.hidden = !part.dataset.platforms.split(" ").includes(id);
  for (const link of box.querySelectorAll("a[data-platform]"))
    if (link.dataset.platform === id) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
};
let id;
try { id = localStorage.getItem("ez-platform"); } catch {}
showPlatform(own.includes(id) ? id : own[0]);
}`;
