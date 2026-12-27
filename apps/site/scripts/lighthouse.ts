/**
 * Scores one page of every kind with Lighthouse, on a phone and on a computer,
 * and fails if a score is too low. Run pnpm build first. It needs Chrome.
 *
 *   pnpm test:lighthouse
 *   CHROME_PATH=/path/to/chrome pnpm test:lighthouse
 */
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "chrome-launcher";
import lighthouse, { desktopConfig } from "lighthouse";
import { libraries } from "../libraries.ts";

/** Speed depends on the computer that runs the check, so it has some room. */
const lowest = { performance: 90, accessibility: 100, "best-practices": 100, seo: 100 };

const root = fileURLToPath(new URL("../../..", import.meta.url));
const reports = join(root, "apps/site/.lighthouse");
const port = 8791;
const origin = `http://localhost:${port}`;

// The home page, each library's own page, and the first guide of each library.
const sitemap = await readFile(join(root, "apps/site/dist/client/sitemap.xml"), "utf8");
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
const pages = [
  "/",
  ...libraries.flatMap(({ slug }) => {
    const guide = paths.find((path) => path.startsWith(`/${slug}/`) && path.includes("/guides/"));
    return guide ? [`/${slug}`, guide] : [`/${slug}`];
  }),
];

// Served by wrangler, so headers and compression are those of the real site.
const server = spawn("pnpm", ["exec", "wrangler", "dev", "--port", String(port)], {
  cwd: root,
  stdio: "ignore",
  detached: true,
});
const stop = () => {
  try {
    process.kill(-server.pid!);
  } catch {}
};
process.on("exit", stop);

async function ready() {
  for (let tries = 0; tries < 60; tries++) {
    if (await fetch(origin).then((r) => r.ok, () => false)) return;
    await new Promise((done) => setTimeout(done, 1000));
  }
  throw new Error(`The site did not start on ${origin}.`);
}

await ready();
await mkdir(reports, { recursive: true });
const chrome = await launch({ chromeFlags: ["--headless=new", "--no-sandbox"] });
const failures: string[] = [];

async function run(path: string, device: "phone" | "computer") {
  const result = await lighthouse(
    origin + path,
    { port: chrome.port, output: "html", logLevel: "error", onlyCategories: Object.keys(lowest) },
    device === "computer" ? desktopConfig : undefined,
  );
  const { lhr, report } = result!;
  if (lhr.runtimeError) throw new Error(`${path}: ${lhr.runtimeError.message}`);
  const scores = Object.entries(lowest).map(([id, least]) => {
    const score = Math.round((lhr.categories[id]!.score ?? 0) * 100);
    return { id, least, score };
  });
  return { lhr, report: report as string, scores };
}

try {
  for (const path of pages) {
    for (const device of ["phone", "computer"] as const) {
      let result = await run(path, device);
      // One slow run can come from a busy computer.
      if (result.scores.some((s) => s.id === "performance" && s.score < s.least))
        result = await run(path, device);
      const { lhr, report, scores } = result;
      console.log(`${device.padEnd(8)} ${path}  ${scores.map((s) => `${s.id} ${s.score}`).join(", ")}`);
      const name = `${device}${path.replaceAll("/", "_")}.html`;
      await writeFile(join(reports, name), report);
      for (const { id, least, score } of scores) {
        if (score >= least) continue;
        const audits = lhr.categories[id]!.auditRefs
          .filter((ref) => ref.weight > 0 && (lhr.audits[ref.id]!.score ?? 1) < 0.9)
          .map((ref) => ref.id);
        failures.push(`${device} ${path}: ${id} ${score}, needs ${least} (${audits.join(", ")})`);
      }
    }
  }
} finally {
  await chrome.kill();
  stop();
}

if (failures.length > 0) {
  console.error(`\n${failures.join("\n")}\n\nThe reports are in apps/site/.lighthouse.`);
  process.exitCode = 1;
}
