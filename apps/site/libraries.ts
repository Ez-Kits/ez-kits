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
    // Moves to the hot-keys repository as
    // { type: "git", repository: "https://github.com/Ez-Kits/hot-keys", branch: "docs/0", path: "docs" }
    source: { type: "path", path: "drafts/hot-keys/docs" },
  },
  {
    slug: "scrollbar",
    // Moves to the scrollbar repository the same way.
    source: { type: "path", path: "drafts/scrollbar/docs" },
  },
  {
    slug: "sync",
    // Moves to the sync repository the same way.
    source: { type: "path", path: "drafts/sync/docs" },
  },
];
