import { posix } from "node:path";
import type { DocsPage } from "./load.ts";
import type { Framework } from "./schema.ts";

export interface Fence {
  language: string;
  /** Undefined when the block is for every framework. */
  frameworks: string[] | undefined;
  file: string | undefined;
  /** What is left of the info string, such as {3-5}. */
  rest: string;
}

export type Line =
  | { type: "text"; text: string; number: number; only?: string[] }
  | {
      type: "fence";
      fence: Fence;
      code: string[];
      marker: string;
      indent: string;
      number: number;
      only?: string[];
      closed: boolean;
    };

/** Splits a page into text lines and code blocks, and resolves :::only. */
export function parseBody(body: string): {
  lines: Line[];
  errors: { line: number; message: string }[];
} {
  const lines: Line[] = [];
  const errors: { line: number; message: string }[] = [];
  const containers: { only?: string[]; line: number }[] = [];
  const source = body.split(/\r?\n/);

  for (let i = 0; i < source.length; i++) {
    const text = source[i]!;
    const number = i + 1;
    const only = containers.findLast((container) => container.only)?.only;

    const open = /^(\s*)(`{3,}|~{3,})(.*)$/.exec(text);
    if (open) {
      const [, indent = "", marker = "", info = ""] = open;
      const code: string[] = [];
      const close = new RegExp(`^\\s*${marker[0]}{${marker.length},}\\s*$`);
      let closed = false;
      while (++i < source.length) {
        if (close.test(source[i]!)) {
          closed = true;
          break;
        }
        code.push(source[i]!);
      }
      if (!closed)
        errors.push({ line: number, message: "This code block never ends." });
      lines.push({
        type: "fence",
        fence: parseFence(info),
        code,
        marker,
        indent,
        number,
        only,
        closed,
      });
      continue;
    }

    const onlyOpen = /^:::\s*only\s*\{([^}]*)\}\s*$/.exec(text);
    if (onlyOpen) {
      if (only)
        errors.push({
          line: number,
          message: ":::only blocks cannot be nested.",
        });
      containers.push({ only: splitList(onlyOpen[1]!), line: number });
      continue;
    }
    if (/^:::\s*only/.test(text)) {
      errors.push({
        line: number,
        message: "Write the framework in braces, for example :::only{react}.",
      });
      continue;
    }
    if (/^:{3,}\s*\S/.test(text)) containers.push({ line: number });
    else if (/^:{3,}\s*$/.test(text)) {
      const container = containers.pop();
      if (!container)
        errors.push({ line: number, message: "This ::: closes nothing." });
      if (container?.only) continue;
    }
    lines.push({ type: "text", text, number, only });
  }

  for (const container of containers)
    errors.push({
      line: container.line,
      message: "This ::: block never ends.",
    });
  return { lines, errors };
}

function parseFence(info: string): Fence {
  let framework: string | undefined;
  let file: string | undefined;
  const rest = info
    .replace(/(?:^|\s)(framework|file)=("[^"]*"|\S+)/g, (_, key, value) => {
      const clean = value.replaceAll('"', "");
      if (key === "framework") framework = clean;
      else file = clean;
      return " ";
    })
    .trim();
  const [language = ""] = rest.split(/[\s{]/, 1);
  return {
    language,
    frameworks: framework === undefined ? undefined : splitList(framework),
    file,
    rest: rest.slice(language.length).trim(),
  };
}

const splitList = (value: string) =>
  value.split(",").map((item) => item.trim());

export const appliesTo = (line: Line, framework: string | undefined) =>
  (!line.only || line.only.includes(framework!)) &&
  (line.type !== "fence" ||
    !line.fence.frameworks ||
    line.fence.frameworks.includes(framework!));

/** Matches the ids that the site gives to headings. */
export const slugify = (text: string) =>
  encodeURIComponent(text.trim().toLowerCase().replace(/\s+/g, "-"));

/** The id of a heading, or undefined for other text. Adds the id to `seen`. */
export function headingOf(text: string, seen: Set<string>): string | undefined {
  const match = /^#{1,6}\s+(.*?)(?:\s*\{#([^}]+)\})?\s*#*$/.exec(text);
  if (!match) return;
  const base = match[2] ?? slugify(match[1]!.replace(/[`*]/g, ""));
  let id = base;
  for (let n = 1; seen.has(id); n++) id = `${base}-${n}`;
  seen.add(id);
  return id;
}

export function headingIds(lines: Line[], framework?: Framework): string[] {
  const seen = new Set<string>();
  for (const line of lines)
    if (line.type === "text" && appliesTo(line, framework))
      headingOf(line.text, seen);
  return [...seen];
}

// Matches a link, whose text can hold inline code, or a piece of inline code.
const LINK = /(\[(?:`[^`]*`|[^\]`])*\]\()([^)\s]+)(\))|`[^`]*`/g;

/** Calls `replace` with each link target outside inline code. */
export const mapLinks = (text: string, replace: (target: string) => string) =>
  text.replace(LINK, (match, before, target, after) =>
    target ? before + replace(target) + after : match,
  );

/** Resolves a relative .md link. Returns undefined for any other target. */
export function resolvePageLink(from: string, target: string) {
  const match = /^([^#:]*)\.md(#.*)?$/.exec(target);
  if (!match || target.startsWith("/")) return;
  return {
    path: posix.normalize(posix.join(posix.dirname(from), match[1]!)),
    hash: match[2] ?? "",
  };
}

export interface RenderOptions {
  /** Undefined leaves out what is for some frameworks only. */
  framework?: Framework;
  /** The address of another page, for example /hot-keys/react/guides/scopes. */
  link: (path: string) => string;
  /** "site" is Markdown for the site build, "markdown" is for agents. */
  target: "site" | "markdown";
}

/** Writes the page for one framework. */
export function renderPage(page: DocsPage, options: RenderOptions): string {
  const out: string[] = [];
  const extension = options.target === "markdown" ? ".md" : "";

  for (const line of parseBody(page.body).lines) {
    if (!appliesTo(line, options.framework)) continue;
    if (line.type === "text") {
      out.push(
        mapLinks(line.text, (target) => {
          const link = resolvePageLink(page.path, target);
          return link
            ? `${options.link(link.path)}${extension}${link.hash}`
            : target;
        }),
      );
      continue;
    }

    const { language, file, rest } = line.fence;
    const { indent, marker } = line;
    const info = [language, rest];
    if (file && options.target === "site")
      out.push(`${indent}<div class="code-file">${file}</div>`, "");
    else if (file) info.push(`title="${file}"`);
    out.push(
      `${indent}${marker}${info.filter(Boolean).join(" ")}`,
      ...line.code,
      `${indent}${marker}`,
    );
  }

  return `${out.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}
