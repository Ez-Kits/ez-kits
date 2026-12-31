export type DocsSource =
  /** A folder in this repository. */
  | { type: "path"; path: string }
  /** The docs folder on a branch that the library moves at each release. */
  | { type: "git"; repository: string; branch: string; path: string };

export interface Library {
  /** First part of the URL, for example hot-keys. */
  slug: string;
  source: DocsSource;
}

export const libraries: Library[] = [
  {
    slug: "hot-keys",
    source: { type: "git", repository: "https://github.com/Ez-Kits/hot-keys", branch: "docs/0", path: "docs" },
  },
  {
    slug: "scrollbar",
    source: { type: "git", repository: "https://github.com/Ez-Kits/scrollbar", branch: "docs/2", path: "docs" },
  },
  {
    slug: "sync",
    source: { type: "git", repository: "https://github.com/Ez-Kits/sync", branch: "chore/split-docs-by-platform", path: "docs" },
  },
];
