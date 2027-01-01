import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { addressOf, checkDocs, findPage, loadDocs, pageSections, renderPage, variantsOf } from "../src/index.ts";

const config = {
  name: "Demo",
  description: "A demo library.",
  home: {
    headline: "A demo",
    highlights: [
      { title: "One", text: "First.", page: "guides/a" },
      { title: "Two", text: "Second.", page: "guides/a" },
    ],
  },
  status: "1.0",
  package: "@ez-kits/demo-{framework}",
  repository: "https://github.com/Ez-Kits/demo",
  frameworks: ["react", "vue"],
  sidebar: [{ title: "Guides", pages: ["guides/a"] }],
};
const head = "---\ntitle: A\ndescription: About A.\n---\n\n";

async function docs(files: Record<string, string>, extra: object = {}) {
  // Every guide needs a demo. Only the tests about that leave it out.
  for (const name of ["a", "b", "c"]) files = { [`demos/guides/${name}/demo.ts`]: "", ...files };
  const dir = await mkdtemp(join(tmpdir(), "docs-kit-"));
  await writeFile(
    join(dir, "docs.json"),
    JSON.stringify({ ...config, ...extra }),
  );
  for (const [file, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, file)), { recursive: true });
    await writeFile(join(dir, file), text);
  }
  return dir;
}

async function messages(files: Record<string, string>, extra?: object) {
  return (await checkDocs(await docs(files, extra))).map(
    ({ file, line, message }) => `${file}:${line} ${message}`,
  );
}

async function render(
  body: string,
  framework: "react" | "vue",
  target: "site" | "markdown" = "site",
) {
  const result = await loadDocs(await docs({ "guides/a.md": head + body }));
  return renderPage(result.docs!.pages.get("guides/a")!, {
    framework,
    target,
    link: (path) => `/demo/${framework}/${path}`,
  });
}

const both =
  "```tsx framework=react file=A.tsx {2}\nr\n```\n\n```vue framework=vue\nv\n```";

test("a good page has no problems", async () => {
  assert.deepEqual(
    await messages({
      "guides/a.md": `${head}## Part one\n\n[down](#part-one) [self](a.md#part-one)\n\n${both}\n`,
    }),
    [],
  );
});

test("keeps only the blocks for one framework", async () => {
  const body = `Hi\n\n${both}\n\n:::only{vue}\nVue text\n:::\n\nBye`;
  assert.equal(
    await render(body, "react"),
    'Hi\n\n<div class="code-file">A.tsx</div>\n\n```tsx {2}\nr\n```\n\nBye\n',
  );
  assert.equal(
    await render(body, "vue"),
    "Hi\n\n```vue\nv\n```\n\nVue text\n\nBye\n",
  );
  assert.match(
    await render(body, "react", "markdown"),
    /```tsx \{2\} title="A\.tsx"/,
  );
});

test("turns relative links into site links, but not inside code", async () => {
  const body =
    "See [`x`](../api/x.md#y), [b](b.md), `[c](c.md)` and [web](https://a.dev/b.md).\n\n```md\n[d](d.md)\n```";
  const site = await render(body, "react");
  assert.match(site, /\[`x`\]\(\/demo\/react\/api\/x#y\)/);
  assert.match(site, /\[b\]\(\/demo\/react\/guides\/b\)/);
  assert.match(site, /`\[c\]\(c\.md\)`/);
  assert.match(site, /\(https:\/\/a\.dev\/b\.md\)/);
  assert.match(site, /\[d\]\(d\.md\)/);
  assert.match(
    await render(body, "react", "markdown"),
    /\(\/demo\/react\/guides\/b\.md\)/,
  );
});

test("reports a missing framework version with its line", async () => {
  assert.deepEqual(
    await messages({
      "guides/a.md": `${head}Text\n\n\`\`\`tsx framework=react\nr\n\`\`\`\n`,
    }),
    ["guides/a.md:8 This example has no Vue version."],
  );
});

test("treats examples with text between them as separate", async () => {
  assert.deepEqual(
    await messages({ "guides/a.md": `${head}${both}\n\nThen\n\n${both}\n` }),
    [],
  );
  assert.equal(
    (await messages({ "guides/a.md": `${head}${both}\n\n${both}\n` })).length,
    2,
  );
});

test("reports broken links and headings", async () => {
  const found = await messages({
    "guides/a.md": `${head}[x](b.md)\n[y](#nope)\n[z](/demo/a)\n[w](../b)\n`,
  });
  assert.equal(found.length, 5);
  assert.match(found[0]!, /^guides\/a\.md:6 .*page that does not exist/);
  assert.match(found[1]!, /^guides\/a\.md:7 .*no heading has that id/);
  assert.match(found[3]!, /^guides\/a\.md:8 .*relative path/);
  assert.match(found[4]!, /^guides\/a\.md:9 .*end in \.md/);
});

test("reports a link to a page the framework does not have", async () => {
  const pages = {
    "guides/a.md": `${head}[b](b.md)\n`,
    "guides/b.md":
      "---\ntitle: B\ndescription: About B.\nframeworks: [vue]\n---\n\nHi\n",
  };
  const sidebar = [{ title: "Guides", pages: ["guides/a", "guides/b"] }];
  assert.deepEqual(await messages(pages, { sidebar }), [
    "guides/a.md:6 The link to b.md is broken for React, which does not have that page.",
  ]);
  pages["guides/a.md"] = `${head}:::only{vue}\n[b](b.md)\n:::\n`;
  assert.deepEqual(await messages(pages, { sidebar }), []);
});

test("reports sidebar, redirect and frontmatter problems", async () => {
  const found = await messages(
    { "guides/b.md": "---\ntitle: B\n---\n\nHi\n", "guides/c.md": `${head}Hi` },
    { redirects: { old: "guides/gone" } },
  );
  // The sidebar page, both highlights, the redirect, and two pages.
  assert.equal(found.length, 6);
  assert.ok(found.some((text) => text.includes("lists guides/a")));
  assert.ok(found.some((text) => text.includes("from old goes to")));
  assert.ok(found.some((text) => text.startsWith("guides/b.md:1 description")));
  assert.ok(found.some((text) => text.startsWith("guides/c.md:1 No sidebar")));
});

test("reports blocks that never end and unknown frameworks", async () => {
  const found = await messages({
    "guides/a.md": `${head}:::only{angular}\nHi\n\`\`\`ts\ncode\n`,
  });
  assert.ok(found.some((text) => text.includes('Unknown framework "angular"')));
  assert.ok(found.some((text) => text.includes("code block never ends")));
  assert.ok(found.some((text) => text.includes("::: block never ends")));
});

test("reports a highlight without a page for every framework", async () => {
  const home = {
    ...config.home,
    highlights: [
      config.home.highlights[0],
      { title: "Two", text: "Second.", page: "guides/b" },
    ],
  };
  assert.deepEqual(
    await messages(
      {
        "guides/a.md": `${head}Text\n`,
        "guides/b.md":
          "---\ntitle: B\ndescription: B.\nframeworks: [vue]\n---\n\nText\n",
      },
      { home, sidebar: [{ title: "Guides", pages: ["guides/a", "guides/b"] }] },
    ),
    [
      'docs.json:1 The highlight "Two" links to guides/b, which does not exist for React.',
    ],
  );
});

test("a guide needs a live demo, or says that it has none", async () => {
  const dir = await mkdtemp(join(tmpdir(), "docs-kit-"));
  await writeFile(join(dir, "docs.json"), JSON.stringify(config));
  await mkdir(join(dir, "guides"));
  const write = (top: string) => writeFile(join(dir, "guides/a.md"), head.replace("\n---\n", `\n${top}---\n`));
  const found = async () => (await checkDocs(dir)).map(({ message }) => message);

  await write("");
  assert.match((await found())[0]!, /needs a live demo in demos\/guides\/a\/demo\.ts/);
  await write("demo: false\n");
  assert.deepEqual(await found(), []);
  await write("demo: false\nbuildsOn: [guides/z]\n");
  assert.match((await found())[0]!, /buildsOn lists guides\/z/);
});

test("code is grouped by heading and framework", async () => {
  const text = `${head}\`\`\`ts\n0\n\`\`\`\n\n## Step 1: don't\n\n${both}\n`;
  const page = (await loadDocs(await docs({ "guides/a.md": text }))).docs!.pages.get("guides/a")!;
  assert.deepEqual(
    pageSections(page, "react").map(({ id, blocks }) => [id, ...blocks.map(({ file, code }) => [file, code])]),
    [["start", [undefined, "0"]], ["step-1-dont", ["A.tsx", "r"]]],
  );
});

test("sidebar groups belong to platforms that exist, and list a page once for each", async () => {
  const files = { "guides/a.md": `${head}Hi\n`, "guides/b.md": `${head}Hi\n` };
  const platforms = [{ id: "web", name: "Web", frameworks: ["react"] }, { id: "ios", name: "iOS" }];
  const frameworks = undefined;
  const shared = { title: "Start", pages: ["guides/a"] };
  const web = { title: "Guides", platforms: ["web"], pages: ["guides/b"] };
  const ios = { title: "Guides", platforms: ["ios"], pages: ["guides/b"] };
  assert.deepEqual(await messages(files, { frameworks, platforms, sidebar: [shared, web, ios] }), []);
  assert.deepEqual(await messages(files, { frameworks, platforms, sidebar: [shared, web, { ...ios, pages: ["guides/a"] }] }), [
    "docs.json:1 The sidebar lists guides/a more than once for ios.",
  ]);
  assert.deepEqual(await messages(files, { frameworks, platforms, sidebar: [shared, web] }), [
    "docs.json:1 No sidebar group is for the platform ios.",
  ]);
  assert.deepEqual(await messages(files, { sidebar: [shared, web] }), [
    'docs.json:1 The sidebar group "Guides" names the platform web, which docs.json does not list.',
  ]);
});

test("each platform has its own frameworks and addresses", async () => {
  const platforms = [
    { id: "web", name: "Web", frameworks: ["react", "svelte"] },
    { id: "ios", name: "iOS" },
  ];
  const files: Record<string, string> = {
    "start.md": `${head}[a](guides/a.md) [b](ios/b.md)\n`,
    "guides/a.md": `${head}[b](../ios/b.md#here)\n`,
    "ios/b.md": `${head}## Here\n\n[a](../guides/a.md)\n`,
  };
  const sidebar = [
    { title: "Start", pages: ["start"] },
    { title: "Guides", platforms: ["web"], pages: ["guides/a"] },
    { title: "Guides", platforms: ["ios"], pages: ["ios/b"] },
  ];
  const extra = { frameworks: undefined, platforms, sidebar };
  assert.deepEqual(await messages(files, extra), []);

  const loaded = (await loadDocs(await docs(files, extra))).docs!;
  const variants = variantsOf(loaded.config);
  assert.deepEqual(variants.map(({ path }) => path), ["web/react", "web/svelte", "ios"]);
  const [react, svelte, ios] = variants;
  assert.deepEqual(loaded.pages.get("ios/b")!.frameworks, []);
  assert.equal(addressOf("ios/b", ios!), "b");
  assert.equal(addressOf("ios/b", svelte!), "ios/b");
  assert.equal(findPage(loaded, svelte!, "start"), svelte);
  assert.equal(findPage(loaded, svelte!, "ios/b")!.path, "ios");
  assert.equal(findPage(loaded, ios!, "guides/a")!.path, react!.path);

  files["b.md"] = `${head}Hi\n`;
  assert.deepEqual(
    await messages(files, { ...extra, sidebar: [...sidebar, { title: "More", platforms: ["ios"], pages: ["b"] }] }),
    ["docs.json:1 ios/b and b have the same address for iOS."],
  );
  assert.deepEqual(await messages(files, { platforms, sidebar }), [
    "docs.json:1 frameworks: Move the frameworks into the platforms that they are for.",
  ]);
});
