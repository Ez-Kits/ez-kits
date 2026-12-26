# Ez Kits

The documentation site for the Ez Kits libraries, built with [Void](https://void.cloud) and Vue.

## Run it

You need Node 24.22 or newer and pnpm.

```bash
pnpm install
pnpm dev      # site with live reload, without search
pnpm build    # full build in apps/site/dist/client, with search
pnpm preview  # serve that build as Cloudflare does, on port 8787
pnpm check    # docs, types and tests. Run pnpm build once first
```

## What is where

- `apps/site`: the site. `libraries.ts` lists the libraries and where their docs are.
- `packages/docs-kit`: reads, checks and renders library docs. Its command is `ez-docs check <folder>`.
- `drafts/hot-keys/docs`: the Hot Keys docs in the new format, until they move to the hot-keys repository.
- `drafts/scrollbar/docs`: the Scrollbar docs in the new format, until they move to the scrollbar repository. They describe version 2.0.2.
- `drafts/sync/docs`: the Ez Sync docs in the new format, converted from the `docs` folder of the sync repository at version 0.5.0.

## How docs reach the site

1. `pnpm sync` reads each library's docs from a folder here, or from a branch of the library's own repository.
2. It checks them, and stops the build at any problem, with the file and line.
3. It writes one page for each framework, a home page for the library, a plain Markdown copy for agents, `llms.txt`, and redirects from the old addresses.

## Search engines and social apps

`apps/site/seo.ts` holds the share tags and the structured data of every page. The build writes the sitemap, `robots.txt`, `_headers` and one share image per page, and stops when a page misses one of them.

## Write a page

A library has one set of docs for all its frameworks. `docs.json` holds the name, the text of the library's home page, the sidebar and the redirects. Write the name without "Ez": menus and the homepage show "Hot Keys", and the library's own pages show "Ez Hot Keys". A page is Markdown:

````md
---
title: Key sequences
description: Run an action when keys are pressed one after another.
---

Text for every framework, with a [link to a page](scopes.md).

```tsx framework=react file=Editor.tsx {3}
// The React version. {3} highlights line 3.
```

```vue framework=vue file=Editor.vue
<!-- The Vue version, right after it. -->
```

:::only{solid}
Text for Solid only.
:::
````

Add `frameworks: [vue]` at the top of a page that only some frameworks have.

## Deploys

Cloudflare builds every push with `npm run build`. A push to `main` goes live on ez-kits.org. A push to a pull request gets a preview link, which Cloudflare posts in a comment there.
