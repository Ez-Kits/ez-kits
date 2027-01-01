import { existsSync } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, posix, relative } from "node:path";
import {
  type Docs,
  type DocsPage,
  type Framework,
  hasDemo,
  pageSections,
  type Section,
} from "@ez-kits/docs-kit";
import { toModule } from "./take-code.ts";

const CODE = new Set(["ts", "tsx", "js", "jsx", "vue", "svelte"]);
/** Where a block without a file name goes, next to the files it imports. */
const UNNAMED = "src/example";

export interface DemoPage {
  library: string;
  framework: Framework;
  page: string;
  title: string;
  dir: string;
  entry: string;
}

/** Everything that a folder of code offers: path to where the code really is. */
type Files = Map<string, string>;

/**
 * Writes the code of a page as real files, one folder per heading:
 *
 *   <section>/<file>          a block with a file name
 *   <section>/src/example.ts  a block without one (example-2 for the second)
 *
 * A file that a section does not have itself comes from, in this order, the
 * demo's own `files` folder, the rest of the page, `demos/files`, and the pages
 * it builds on.
 * So `./storage` finds the same file that a reader would have by then.
 * CSS adds up: the pages it builds on, then every block of this page.
 */
export async function writePage(
  docs: Docs,
  library: string,
  page: DocsPage,
  framework: Framework,
  out: string,
  mount: string = framework,
): Promise<DemoPage> {
  const dir = join(out, framework, page.path);
  const demo = join(docs.dir, "demos", page.path);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  for (const entry of await readdir(demo)) {
    if (["files", "sections", "test.ts"].includes(entry)) continue;
    // name.react.tsx is what the demo imports as "./name" for React.
    const [, name, only, extension] = /^(.+)\.(react|vue|svelte|solid)(\.tsx?)$/.exec(entry) ?? [];
    if (only && only !== framework) continue;
    await cp(join(demo, entry), join(dir, only ? `${name}${extension}` : entry), { recursive: true });
  }

  const css = new Map<string, string>();
  const folders: { dir: string; own: Files }[] = [];
  const sources: Files[] = [];

  const give = async (from: string, name: string) => {
    const own: Files = new Map();
    if (existsSync(from)) await copyFiles(from, join(dir, name), own);
    folders.push({ dir: join(dir, name), own });
    return own;
  };
  const given = await give(join(demo, "files"), "files");
  const shared = await give(join(docs.dir, "demos/files"), "shared");

  const read = async (from: DocsPage, prefix: string) => {
    const files: Files = new Map();
    for (const section of pageSections(from, framework)) {
      const own = await writeSection(from, section, join(dir, prefix, section.id), css);
      folders.push({ dir: join(dir, prefix, section.id), own });
      for (const [path, target] of own) if (!files.has(path)) files.set(path, target);
    }
    return files;
  };
  const base: Files[] = [];
  for (const path of page.frontmatter.buildsOn ?? [])
    base.push(await read(docs.pages.get(path)!, basename(path)));
  sources.push(given, await read(page, ""), shared, ...base.reverse());

  if (existsSync(join(demo, "sections")))
    for (const id of await readdir(join(demo, "sections"))) {
      const folder = folders.find((item) => item.dir === join(dir, id));
      if (!folder) throw new Error(`${page.file} has no code under #${id}.`);
      await copyFiles(join(demo, "sections", id), folder.dir, folder.own);
    }

  // `App.ts` and `App.tsx` are both "./App", so only the first of them counts.
  const all = new Map<string, [path: string, target: string]>();
  for (const files of sources)
    for (const [path, target] of files)
      if (!path.startsWith(UNNAMED) && !all.has(importPath(path))) all.set(importPath(path), [path, target]);
  for (const folder of folders) {
    for (const [path, text] of css) await write(join(folder.dir, path), text);
    const own = new Set([...folder.own.keys()].map(importPath));
    for (const [name, [path, target]] of all) {
      if (own.has(name)) continue;
      await write(join(folder.dir, path.replace(/\.(vue|svelte)$/, "$&.ts")), again(join(folder.dir, path), target));
    }
  }

  const entry = join(dir, "_entry.ts");
  const up = relative(dir, out).replaceAll("\\", "/");
  const provider = ["tsx", "ts"]
    .map((extension) => `demos/provider.${framework}.${extension}`)
    .find((file) => existsSync(join(docs.dir, file)));
  await write(
    entry,
    `import { start } from "ez-demo";
import { mounter } from "${up}/_mount/${mount}";
${provider ? `import provider from "${up}/_docs/${provider.slice(6)}";` : "const provider = undefined;"}

start(mounter(provider), () => import("./demo"));
`,
  );
  return { library, framework, page: page.path, title: page.frontmatter.title, dir, entry };
}

/** The Ez Kits packages that the demo of a page needs, and that are not installed. */
export async function unreleasedPackages(page: DemoPage, library: string): Promise<string[]> {
  const missing = new Set<string>();
  const files = new Set([page.entry]);
  // Follows the imports, because a page also has code that its demo does not run.
  for (const file of files)
    for (const [, id] of (await readFile(file, "utf8")).matchAll(/(?:\bfrom|\bimport|\bURL\()\s*\(?\s*["']([^"']+)["']/g)) {
      const name = /^@ez-kits\/[^/]+/.exec(id!)?.[0];
      if (name && !existsSync(join(library, "node_modules", name))) missing.add(name);
      if (!id!.startsWith(".")) continue;
      const found = ["", ".ts", ".tsx"].map((end) => join(dirname(file), id! + end)).find((path) => extname(path) && existsSync(path));
      if (found && CODE.has(extname(found).slice(1))) files.add(found);
    }
  return [...missing].sort();
}

/** Puts a note in the place of a demo that cannot run yet. */
export async function showUnreleased(page: DemoPage, missing: string[]) {
  const hint = `This demo runs once ${missing.join(" and ")} is on npm.`;
  await writeFile(
    page.entry,
    `import { start } from "ez-demo";

const tab = { title: "Not released yet", hint: ${JSON.stringify(hint)}, run() {} };
start(() => () => {}, async () => ({ default: { tabs: [tab] } }));
`,
  );
}

async function writeSection(page: DocsPage, section: Section, dir: string, css: Map<string, string>) {
  const own: Files = new Map();
  for (const block of section.blocks) {
    if (block.language === "css" && block.file) {
      css.set(block.file, `${css.get(block.file) ?? ""}${block.code}\n\n`);
      continue;
    }
    if (!CODE.has(block.language)) continue;
    // A bundler's own settings are not part of the app.
    if (/\.config\.\w+$/.test(block.file ?? "")) continue;
    let path = block.file ?? `${UNNAMED}.${block.language}`;
    const extension = extname(path);
    for (let n = 2; own.has(path); n++)
      path = `${(block.file ?? UNNAMED).replace(/\.\w+$/, "")}-${n}${extension}`;
    let code: string;
    try {
      code = toModule(block);
    } catch {
      // Such as two ways to declare the same thing. A demo that needs it fails.
      continue;
    }
    const file = join(dir, path);
    await write(file, `${block.language === "vue" || block.language === "svelte" ? "" : `// ${page.file}:${block.line}\n`}${code}`);
    own.set(path, file);
  }
  return own;
}

async function copyFiles(from: string, to: string, own: Files) {
  for (const entry of await readdir(from, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = relative(from, join(entry.parentPath, entry.name)).replaceAll("\\", "/");
    await mkdir(dirname(join(to, path)), { recursive: true });
    await cp(join(from, path), join(to, path));
    own.set(path, join(to, path));
  }
}

/** A file that hands on the module at `target`, so that it is never loaded twice. */
function again(from: string, target: string) {
  let path = relative(dirname(from), target).replaceAll("\\", "/");
  if (!path.startsWith(".")) path = `./${path}`;
  path = path.replace(/\.tsx?$/, "");
  return `export * from "${path}";\nimport * as all from "${path}";\nexport default Reflect.get(all, "default");\n`;
}

const importPath = (path: string) => path.replace(/\.[tj]sx?$/, "");

async function write(path: string, text: string) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

export const publicPath = ({ library, framework, page }: DemoPage) =>
  posix.join("/demos", library, framework, page);
