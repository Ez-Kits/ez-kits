import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { parse } from "yaml";
import type { z } from "zod";
import {
  type DocsConfig,
  docsConfigSchema,
  type Framework,
  type Frontmatter,
  platformsOf,
  frontmatterSchema,
} from "./schema.ts";

export interface Problem {
  file: string;
  line: number;
  message: string;
}

export interface DocsPage {
  /** Path without the extension, for example guides/sequences. */
  path: string;
  file: string;
  frontmatter: Frontmatter;
  frameworks: Framework[];
  body: string;
  /** Line of the file on which the body starts. */
  bodyLine: number;
}

export interface Docs {
  dir: string;
  config: DocsConfig;
  pages: Map<string, DocsPage>;
}

export interface LoadResult {
  docs: Docs | undefined;
  problems: Problem[];
}

export async function loadDocs(dir: string): Promise<LoadResult> {
  const problems: Problem[] = [];
  const config = await loadConfig(dir, problems);
  if (!config) return { docs: undefined, problems };

  const pages = new Map<string, DocsPage>();
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) =>
      relative(dir, join(entry.parentPath, entry.name)).split(sep).join("/"),
    )
    .sort();

  for (const file of files) {
    const source = await readFile(join(dir, file), "utf8");
    const page = parsePage(file, source, config, problems);
    if (page) pages.set(page.path, page);
  }

  return { docs: { dir, config, pages }, problems };
}

async function loadConfig(dir: string, problems: Problem[]) {
  const file = "docs.json";
  try {
    const parsed = docsConfigSchema.safeParse(
      JSON.parse(await readFile(join(dir, file), "utf8")),
    );
    if (parsed.success) return parsed.data;
    addIssues(problems, file, parsed.error);
  } catch (error) {
    problems.push({ file, line: 1, message: (error as Error).message });
  }
}

export function parsePage(
  file: string,
  source: string,
  config: DocsConfig,
  problems: Problem[],
): DocsPage | undefined {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(source);
  if (!match) {
    problems.push({
      file,
      line: 1,
      message: "The page needs a title and description between --- lines.",
    });
    return;
  }

  let data: unknown;
  try {
    data = parse(match[1]!);
  } catch (error) {
    problems.push({ file, line: 1, message: (error as Error).message });
    return;
  }

  const path = file.replace(/\.md$/, "");
  const parsed = frontmatterSchema.safeParse(data);
  if (!parsed.success) {
    addIssues(problems, file, parsed.error);
    return;
  }

  return {
    path,
    file,
    frontmatter: parsed.data,
    frameworks: parsed.data.frameworks ?? frameworksFor(path, config),
    body: source.slice(match[0].length),
    bodyLine: match[0].split("\n").length,
  };
}

/** The frameworks of the platforms that list the page, or else of the library. */
function frameworksFor(path: string, { frameworks, platforms, sidebar }: DocsConfig) {
  if (!platforms) return frameworks;
  const ids = sidebar
    .filter((group) => group.pages.includes(path))
    .flatMap((group) => platformsOf(group, platforms));
  return frameworks.filter((name) =>
    platforms.some((platform) => ids.includes(platform.id) && platform.frameworks?.includes(name)),
  );
}

function addIssues(problems: Problem[], file: string, error: z.ZodError) {
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    problems.push({
      file,
      line: 1,
      message: path ? `${path}: ${issue.message}` : issue.message,
    });
  }
}
