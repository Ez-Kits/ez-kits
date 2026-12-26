/**
 * Opens every demo in a real browser and does what its guide says.
 *
 *   node scripts/test.ts                    every demo
 *   node scripts/test.ts react/guides/ev    those whose address holds the text
 */
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Frame, type Locator, type Page } from "playwright-core";
import { libraries } from "../../site/libraries.ts";

export interface Tools {
  page: Page;
  frame: Frame;
  /** Opens one of the demo's tabs from the start. */
  open(tab: string): Promise<void>;
  /** Presses a button by its text. */
  click(button: string): Promise<void>;
  /** Presses a button that reloads the demo, and waits for the new page. */
  reload(button: string): Promise<void>;
  /** The lines in one of the demo's lists. */
  rows(list: string): Locator;
  /** Presses keys, after a click on an empty place if nothing has the focus. */
  press(keys: string): Promise<void>;
  sees(text: string | RegExp): Promise<void>;
  /** Fails if the text shows up within a short while. */
  never(text: string | RegExp): Promise<void>;
  /** Fails unless the demo kept the last press of this key from the browser. */
  prevented(key: string): Promise<void>;
}
export type Check = (tools: Tools) => Promise<void>;

const site = fileURLToPath(new URL("../../site", import.meta.url));
const root = join(site, "public");
const wanted = process.argv[2] ?? "";
const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".wasm": "application/wasm",
};
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url!, "http://localhost").pathname);
  if (path === "/frame")
    return response.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><iframe style='width:760px;border:0'></iframe>");
  const file = join(root, extname(path) ? path : `${path}.html`);
  if (!existsSync(file)) return response.writeHead(404).end();
  response
    .writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" })
    .end(await readFile(file));
});
await new Promise<void>((done) => server.listen(0, done));
const address = server.address();
const origin = `http://localhost:${typeof address === "object" && address ? address.port : ""}`;

const demos = (await readdir(join(root, "demos"), { recursive: true }))
  .filter((file) => file.endsWith(".html"))
  .map((file) => file.replaceAll("\\", "/").slice(0, -5))
  .filter((demo) => demo.includes(wanted))
  .sort();

const executablePath =
  process.env.CHROMIUM_PATH ??
  ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((path) => existsSync(path));
const browser = await chromium.launch({ executablePath });

/** A page that is stuck in a loop answers nothing, not even a timeout. */
const run = (demo: string) =>
  Promise.race([
    check(demo),
    new Promise<string>((done) => setTimeout(done, 60_000, "took more than a minute.")),
  ]);

async function check(demo: string): Promise<string | undefined> {
  const [slug, , ...rest] = demo.split("/");
  const source = libraries.find((library) => library.slug === slug)!.source;
  const folder =
    source.type === "path" ? join(site, "../..", source.path) : join(site, ".cache", slug!, source.path);
  const file = join(folder, "demos", rest.join("/"), "test.ts");
  if (!existsSync(file)) return `has no ${relative(folder, file)}`;
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  try {
    await page.addInitScript(() => {
      addEventListener("keydown", (event) => {
        setTimeout(() => {
          document.documentElement.dataset.last = `${event.key} ${event.defaultPrevented}`;
        });
      });
    });
    await page.goto(`${origin}/frame`);
    await page.evaluate((src) => {
      document.querySelector("iframe")!.src = src;
    }, `/demos/${demo}`);
    const find = async () => {
      for (;;) {
        const frame = page.frames().find((item) => item.url().includes("/demos/"));
        if (frame) return frame;
        await page.waitForTimeout(20);
      }
    };
    const frame = await find();
    const ready = () =>
      frame.waitForFunction(() => document.body?.dataset.ready ?? document.body?.dataset.failed);
    await ready();
    const { default: doCheck } = (await import(file)) as { default: Check };
    await doCheck({
      page,
      frame,
      async open(tab) {
        const button = frame.locator(".tabs button", { hasText: tab });
        await button.click();
        await frame.waitForFunction(
          (title) => document.body.dataset.ready === title || document.body.dataset.failed,
          tab,
        );
      },
      async press(keys) {
        const typing = await frame.evaluate(() => /INPUT|DIV/.test(document.activeElement?.tagName ?? "") && document.hasFocus());
        if (!typing) await frame.locator("body").click({ position: { x: 4, y: 4 } });
        await page.keyboard.press(keys);
      },
      click: (name) => frame.getByRole("button", { name, exact: true }).click(),
      async reload(name) {
        await frame.evaluate(() => {
          document.documentElement.dataset.old = "true";
        });
        await frame.getByRole("button", { name, exact: true }).click();
        await frame.waitForFunction(
          () => !document.documentElement.dataset.old && (document.body?.dataset.ready ?? document.body?.dataset.failed),
        );
      },
      rows: (title) =>
        frame
          .locator(".pane", { has: frame.getByRole("heading", { name: title, exact: true }) })
          .locator("li:not(.empty)"),
      sees: (text) => frame.getByText(text).first().waitFor(),
      async never(text) {
        await page.waitForTimeout(250);
        if (await frame.getByText(text).first().isVisible()) throw new Error(`"${text}" should not show.`);
      },
      async prevented(key) {
        const last = await frame.evaluate(async () => {
          await new Promise((done) => setTimeout(done, 20));
          return document.documentElement.dataset.last;
        });
        if (last !== `${key} true`) throw new Error(`The browser got the key: ${last}`);
      },
    });
    const failed = await frame.evaluate(() => document.body.dataset.failed);
    if (failed) problems.push(failed);
  } catch (error) {
    problems.push((error as Error).message);
    const shot = process.env.SHOTS && join(process.env.SHOTS, `${demo.replaceAll("/", "-")}.png`);
    if (shot) await page.screenshot({ path: shot, fullPage: true });
  } finally {
    await context.close();
  }
  return problems.length > 0 ? [...new Set(problems)].join("\n    ") : undefined;
}

let failures = 0;
const queue = [...demos];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let demo = queue.shift(); demo; demo = queue.shift()) {
      const problem = await run(demo);
      if (problem) failures++;
      console.log(problem ? `FAIL ${demo}\n    ${problem}` : `ok   ${demo}`);
    }
  }),
);
console.log(`${demos.length - failures} of ${demos.length} demos work.`);
process.exit(failures > 0 || demos.length === 0 ? 1 : 0);
