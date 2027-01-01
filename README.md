# Ez Kits

The documentation site for the Ez Kits libraries, built with [Void](https://void.cloud) and Vue.

## Run it

You need Node 24.22 or newer and pnpm.

```bash
pnpm install
pnpm dev      # site with live reload, without search
pnpm build    # full build in apps/site/dist/client, with search
pnpm preview  # serve that build as Cloudflare does, on port 8787
pnpm check    # types and tests. Run pnpm build once first
pnpm test:demos  # uses every live demo in Chrome. Run pnpm build first
pnpm test:lighthouse  # speed, search engine and accessibility scores. Run pnpm build first
```

## What is where

- `apps/site`: the site. `libraries.ts` lists the libraries and where their docs are.
- `apps/demos`: builds the live demos at the end of the guides, and tests them.
- `packages/docs-kit`: reads, checks and renders library docs. Its command is `ez-docs check <folder>`.

## How docs reach the site

1. `pnpm sync` reads each library's docs from a branch of the library's own repository.
2. It checks them, and stops the build at any problem, with the file and line.
3. It writes one page for each platform and framework, a home page for the library, a plain Markdown copy for agents, `llms.txt`, and redirects from the old addresses.

## Docs in the library's own repository

The docs of a library live in its repository, in `docs/`, next to the code they describe. Two workflows here do the work, and a library calls them:

- `check-library-docs.yml` runs on the library's pull requests. It builds this site with the docs of the pull request, and tries the live demos with its packages.
- `publish-library-docs.yml` runs after a release. It copies `docs/` to a branch named after the major version, such as `docs/2`, and starts a build of ez-kits.org. Run the library's Docs workflow by hand to publish a change of the docs without a release.

Each library needs the secret `EZ_KITS_DEPLOY_HOOK`: the address of a deploy hook for `main`, from the Worker's settings in Cloudflare (Builds, Deploy Hooks).

### Preview the docs of a pull request

Cloudflare builds this site with the docs of each pull request in a library, and posts a preview link there. Every push that changes `docs/` updates it. The live demos run the released packages. A demo that needs a package that is not on npm yet says so, and `check-library-docs.yml` still runs it. When a demo needs unreleased code of a package that is on npm, there is no preview.

The library has its own Worker for this, `ez-kits-sync` for Sync, so nothing reaches ez-kits.org. To set up another library, let Cloudflare's GitHub app read its repository, and connect a new Worker to it with these build settings:

- Build command: `git clone --quiet --depth 1 https://github.com/Ez-Kits/ez-kits .ez-kits && cd .ez-kits && pnpm install --frozen-lockfile && EZ_DOCS="<library>=$OLDPWD/docs" pnpm build`
- Deploy command: `.ez-kits/node_modules/.bin/wrangler deploy --config .ez-kits/wrangler.jsonc --name ez-kits-<library>`
- Preview deploy command: `.ez-kits/node_modules/.bin/wrangler preview --config .ez-kits/wrangler.jsonc --worker-name ez-kits-<library>`
- Watch paths: `docs/*`
- Build variables: `SKIP_DEPENDENCY_INSTALL=true`, and `NODE_VERSION` as in `.node-version`

To see docs that you are writing in a checkout of the library next to this one:

```bash
EZ_DOCS=hot-keys=../hot-keys/docs pnpm dev
```

The live site runs the demos with the newest release of the major version that the docs describe. Elsewhere, the lockfile decides.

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

## Platforms

A library that runs on several platforms, with different code for each, lists them in `docs.json`, in place of `frameworks`. Each platform has its own frameworks, or none, such as iOS. A sidebar group names the platforms it is for, and a group without `platforms` is for all of them:

```json
"platforms": [
  { "id": "web", "name": "Web", "frameworks": ["react", "vue"] },
  { "id": "ios", "name": "iOS" }
],
"sidebar": [
  { "title": "Start here", "pages": ["getting-started/introduction"] },
  { "title": "Guides", "platforms": ["web"], "pages": ["guides/accounts"] },
  { "title": "Guides", "platforms": ["ios"], "pages": ["ios/accounts"] }
]
```

The platform comes first in the address, then the framework, if the platform has any. A folder named after the platform is not in the address twice:

| File | Address |
| --- | --- |
| `guides/accounts.md` | `/sync/web/react/guides/accounts` and `/sync/web/vue/guides/accounts` |
| `ios/accounts.md` | `/sync/ios/accounts` |
| `getting-started/introduction.md` | one for each platform and framework, such as `/sync/ios/getting-started/introduction` |

- **Switchers:** the platform switcher is on every docs page, and the framework switcher where the platform has more than one. They go to the same page, or to the page with the same last part in its address, such as `accounts` for `guides/accounts`, or else to the first page that is about the platform.
- **Links:** write them between files as usual. A link to a page that the reader's platform does not have goes to the platform that has it.
- **Code for one framework**, and `:::only`, is left out on a platform without frameworks.
- **Shared pages:** the copies name the first one as the original for search engines, and the sitemap lists only that one. Search on the site stays on the reader's platform.
- **Old addresses:** when a library gets platforms, `/sync/react/<page>` leads to the new address.
- The library's home page is about the first platform, which needs frameworks.

The reader has chosen a platform, so the sidebar need not name it again. Add `sidebarTitle: Accounts` at the top of a page titled "Accounts on iOS". The sidebar and the previous and next links show it. The page itself, search and search engines keep the full title.

## Library home pages

`LibraryHome.vue` builds the page of every library: the name, the install command, the setup code from the installation page (or the quick start), and the `highlights` in `docs.json`. A library can add a large scene (`<Name>Scene.vue`) and a set of live features (`<Name>Features.vue`), listed in `scenes`. Then `highlights` holds what those do not show yet. List them with `whenSeen`: the browser gets their code when the reader comes near, so a phone shows the top of the page sooner. They read the framework with `useDocs`, not from a prop.

## Live demos

Every guide ends with a live demo that runs the code blocks of that guide, once for each framework. The build takes the blocks from the page, so a guide with broken code stops the build or fails `pnpm test:demos`. `ez-docs check` reports a page in `guides/` without a demo. Other pages may have one too.

A demo lives with the docs, in `demos/<page>/`:

- `demo.ts` lists the tabs. It imports the guide's code by heading: `./<heading>/<file>` for a block with `file=`, and `./<heading>/src/example` (then `example-2`) for one without.
- `test.ts` does in a browser what the guide says, and fails if the result is not there.
- `files/` holds files that the guide leaves to the reader. `name.react.ts` is what `./name` means in React.
- `demos/provider.<framework>`, `demos/files/` and `demos/stand-ins/` serve all demos of the library. Stand-ins replace what a browser does not have, such as Firebase or `cloudflare:workers`.

At the top of a page, `buildsOn: [getting-started/quick-start]` adds the code of pages that the reader has already followed, and `demo: false` says that a guide has no code to run. The versions of the libraries are in `apps/demos/libraries/<library>/package.json`.

After a build, the log names the code that no demo runs.

## Lighthouse

`pnpm test:lighthouse` scores the home page, each library's page and one of its guides, on a phone and on a computer. SEO, accessibility and best practices must score 100, and performance 90 or more. Pull requests run it too. The 404 page is left out, because it asks search engines to skip it.

## Deploys

Cloudflare builds every push with `npm run build`. A push to `main` goes live on ez-kits.org. A push to a pull request gets a preview link, which Cloudflare posts in a comment there.
