/**
 * Installs other versions of the libraries than the lockfile has, for the demos to run.
 *
 *   node scripts/use-packages.ts <folder>   the packed packages (.tgz) in a folder
 *   node scripts/use-packages.ts released   the newest release that the docs describe
 */
import { execFileSync } from "node:child_process";
import { appendFile, readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { libraries } from "../../site/libraries.ts";

const root = fileURLToPath(new URL("../../..", import.meta.url));

/** The branch docs/2 describes the newest 2.x, so its demos need that one too. */
async function useReleased(): Promise<boolean> {
  // Only for the site that Cloudflare builds. Elsewhere, the same commit gives the same result.
  if (!process.env.WORKERS_CI) return false;
  let changed = false;
  for (const { slug, source } of libraries) {
    const major = source.type === "git" && /^docs\/(\d+)$/.exec(source.branch)?.[1];
    if (!major) continue;
    const file = join(root, "apps/demos/libraries", slug, "package.json");
    const manifest = JSON.parse(await readFile(file, "utf8")) as { dependencies: Record<string, string> };
    for (const [name, version] of Object.entries(manifest.dependencies)) {
      if (!name.startsWith("@ez-kits/")) continue;
      const found = JSON.parse(
        execFileSync("npm", ["view", `${name}@${major}`, "version", "--json"], { encoding: "utf8" }),
      ) as string | string[];
      const newest = [found].flat().sort(new Intl.Collator("en", { numeric: true }).compare).at(-1)!;
      if (newest === version) continue;
      console.log(`${name} ${newest}, instead of ${version}`);
      manifest.dependencies[name] = newest;
      changed = true;
    }
    if (changed) await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
  }
  return changed;
}

async function usePacked(folder: string): Promise<boolean> {
  const lines: string[] = [];
  const packages = new Map<string, string>();
  for (const entry of await readdir(folder)) {
    if (!entry.endsWith(".tgz")) continue;
    const file = join(folder, entry);
    const manifest = execFileSync("tar", ["-xOzf", file, "package/package.json"], { encoding: "utf8" });
    const { name } = JSON.parse(manifest) as { name: string };
    console.log(`${name} from ${entry}`);
    packages.set(name, file);
    lines.push(`  "${name}": "file:${file}"\n`);
  }
  // A package that is not on npm yet cannot be in the lockfile, so only this check has it.
  const slug = process.env.EZ_DOCS?.split("=")[0];
  if (slug) {
    const file = join(root, "apps/demos/libraries", slug, "package.json");
    const manifest = JSON.parse(await readFile(file, "utf8")) as { dependencies: Record<string, string> };
    for (const [name, packed] of packages) manifest.dependencies[name] ??= `file:${packed}`;
    await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
  }
  if (lines.length === 0) throw new Error(`${folder} has no packed packages.`);
  await appendFile(join(root, "pnpm-workspace.yaml"), `overrides:\n${lines.join("")}`);
  return true;
}

const choice = process.argv[2];
if (!choice) throw new Error('Name a folder of packed packages, or write "released".');
const changed =
  choice === "released" ? await useReleased() : await usePacked(resolve(process.env.INIT_CWD ?? ".", choice));
if (changed) execFileSync("pnpm", ["install", "--no-frozen-lockfile"], { cwd: root, stdio: "inherit" });
