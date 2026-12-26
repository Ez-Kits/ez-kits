import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Docs, DocsPage } from "./load.ts";
import { appliesTo, headingOf, parseBody } from "./render.ts";
import type { Framework } from "./schema.ts";

/** Where the demo of a page is, seen from the docs folder. */
export const demoFile = (page: DocsPage) => `demos/${page.path}/demo.ts`;
export const hasDemo = (docs: Docs, page: DocsPage) =>
  existsSync(join(docs.dir, demoFile(page)));

export interface Block {
  language: string;
  file: string | undefined;
  code: string;
  /** Line of the page on which the block starts. */
  line: number;
}

/** The code under one heading. */
export interface Section {
  /**
   * The heading's id, without anything that a folder name cannot hold. "start"
   * for what stands above the first heading.
   */
  id: string;
  blocks: Block[];
}

/** The code blocks of a page for one framework, grouped by heading. */
export function pageSections(page: DocsPage, framework: Framework): Section[] {
  const sections: Section[] = [{ id: "start", blocks: [] }];
  const seen = new Set<string>();
  for (const line of parseBody(page.body).lines) {
    if (!appliesTo(line, framework)) continue;
    if (line.type === "text") {
      const id = headingOf(line.text, seen);
      if (id)
        sections.push({
          id: decodeURIComponent(id).replace(/[^\w-]/g, ""),
          blocks: [],
        });
      continue;
    }
    const { language, file } = line.fence;
    const indent = new RegExp(`^ {0,${line.indent.length}}`);
    sections.at(-1)!.blocks.push({
      language,
      file,
      code: line.code.map((text) => text.replace(indent, "")).join("\n"),
      line: line.number + page.bodyLine - 1,
    });
  }
  return sections.filter((section) => section.blocks.length > 0);
}
