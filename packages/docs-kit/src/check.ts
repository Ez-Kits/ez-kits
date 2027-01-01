import { demoFile, hasDemo } from "./demo.ts";
import { type Docs, type DocsPage, loadDocs, type Problem } from "./load.ts";
import {
  appliesTo,
  headingIds,
  type Line,
  mapLinks,
  parseBody,
  resolvePageLink,
} from "./render.ts";
import { type Framework, frameworkNames, frameworks, platformsOf } from "./schema.ts";
import { addressOf, findPage, sidebarOf, variantsOf } from "./variants.ts";

/** Reports every problem that would break or weaken the published docs. */
export async function checkDocs(dir: string): Promise<Problem[]> {
  const { docs, problems } = await loadDocs(dir);
  if (docs) {
    checkSidebar(docs, problems);
    const parsed = new Map(
      [...docs.pages.values()].map((page) => [page.path, parseBody(page.body)]),
    );
    for (const page of docs.pages.values()) {
      const { lines, errors } = parsed.get(page.path)!;
      const report = (line: number, message: string) =>
        problems.push({
          file: page.file,
          line: line + page.bodyLine - 1,
          message,
        });
      for (const error of errors) report(error.line, error.message);
      checkBlocks(page, lines, report);
      checkLinks(docs, page, lines, (path) => parsed.get(path)!.lines, report);
      checkDemo(docs, page, problems);
    }
  }
  return problems.sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line,
  );
}

type Report = (line: number, message: string) => void;

function checkSidebar({ config, pages }: Docs, problems: Problem[]) {
  const file = "docs.json";
  const listed = config.sidebar.flatMap((group) => group.pages);
  for (const path of new Set(listed)) {
    if (!pages.has(path))
      problems.push({
        file,
        line: 1,
        message: `The sidebar lists ${path}, but ${path}.md does not exist.`,
      });
  }
  // Two platforms can share a page, each in a group of its own.
  const known = config.platforms?.map(({ id }) => id) ?? [];
  for (const platform of config.platforms ? known : [undefined]) {
    const theirs = config.sidebar
      .filter((group) => !platform || platformsOf(group, config.platforms).includes(platform))
      .flatMap((group) => group.pages);
    for (const path of new Set(theirs))
      if (theirs.indexOf(path) !== theirs.lastIndexOf(path))
        problems.push({
          file,
          line: 1,
          message: `The sidebar lists ${path} more than once${platform ? ` for ${platform}` : ""}.`,
        });
    if (platform && !config.sidebar.some((group) => group.platforms?.includes(platform)))
      problems.push({
        file,
        line: 1,
        message: `No sidebar group is for the platform ${platform}.`,
      });
    if (known.indexOf(platform!) !== known.lastIndexOf(platform!))
      problems.push({ file, line: 1, message: `The platform ${platform} is listed more than once.` });
  }
  for (const group of config.sidebar)
    for (const platform of group.platforms ?? [])
      if (!known.includes(platform))
        problems.push({
          file,
          line: 1,
          message: `The sidebar group "${group.title}" names the platform ${platform}, which docs.json does not list.`,
        });
  for (const variant of variantsOf(config)) {
    const addresses = new Map<string, string>();
    for (const path of new Set(sidebarOf({ dir: "", config, pages }, variant).flatMap((group) => group.pages))) {
      const address = addressOf(path, variant);
      const other = addresses.get(address);
      if (other)
        problems.push({
          file,
          line: 1,
          message: `${other} and ${path} have the same address for ${variant.platform!.name}.`,
        });
      addresses.set(address, path);
    }
  }
  for (const page of pages.values()) {
    if (!listed.includes(page.path))
      problems.push({
        file: page.file,
        line: 1,
        message: "No sidebar group in docs.json lists this page.",
      });
    for (const name of page.frameworks)
      if (!config.frameworks.includes(name))
        problems.push({
          file: page.file,
          line: 1,
          message: `docs.json does not list the framework ${name}.`,
        });
  }
  for (const { title, page } of config.home.highlights) {
    // With platforms, the home page is about the first one.
    const first = config.platforms?.[0];
    const shown = !first || config.sidebar.some((group) => group.pages.includes(page) && platformsOf(group, config.platforms).includes(first.id));
    const missing = (first?.frameworks ?? config.frameworks).filter(
      (name) => !shown || !pages.get(page)?.frameworks.includes(name),
    );
    if (missing.length > 0)
      problems.push({
        file,
        line: 1,
        message: `The highlight "${title}" links to ${page}, which does not exist for ${missing.map((name) => frameworkNames[name]).join(", ")}.`,
      });
  }
  for (const [from, to] of Object.entries(config.redirects))
    if (!pages.has(to))
      problems.push({
        file,
        line: 1,
        message: `The redirect from ${from} goes to ${to}, which does not exist.`,
      });
}

/** A guide that nobody runs goes wrong without anyone noticing. */
function checkDemo(docs: Docs, page: DocsPage, problems: Problem[]) {
  const report = (message: string) =>
    problems.push({ file: page.file, line: 1, message });
  const { demo, buildsOn = [] } = page.frontmatter;
  if (page.path.startsWith("guides/") && demo !== false && !hasDemo(docs, page))
    report(
      `This guide needs a live demo in ${demoFile(page)}. Write "demo: false" at the top if it has no code to run.`,
    );
  if (demo === false && hasDemo(docs, page))
    report(`"demo: false" is at the top, but ${demoFile(page)} exists.`);
  for (const path of buildsOn) {
    const other = docs.pages.get(path);
    if (!other) report(`buildsOn lists ${path}, which does not exist.`);
    else
      for (const name of page.frameworks)
        if (!other.frameworks.includes(name))
          report(
            `buildsOn lists ${path}, which ${frameworkNames[name]} does not have.`,
          );
  }
}

function checkBlocks(page: DocsPage, lines: Line[], report: Report) {
  let group: Extract<Line, { type: "fence" }>[] = [];
  const endGroup = () => {
    const first = group[0];
    if (first) {
      const wanted = page.frameworks.filter(
        (name) => !first.only || first.only.includes(name),
      );
      const found = group.flatMap((line) => line.fence.frameworks ?? []);
      for (const name of wanted) {
        const count = found.filter((item) => item === name).length;
        if (count === 0)
          report(
            first.number,
            `This example has no ${frameworkNames[name]} version.`,
          );
        if (count > 1)
          report(
            first.number,
            `This example has ${count} ${frameworkNames[name]} versions in a row. Put text between two examples.`,
          );
      }
    }
    group = [];
  };

  for (const line of lines) {
    const names = [
      ...(line.only ?? []),
      ...(line.type === "fence" ? (line.fence.frameworks ?? []) : []),
    ];
    for (const name of names)
      if (!(frameworks as readonly string[]).includes(name))
        report(line.number, `Unknown framework "${name}".`);
      else if (!(page.frameworks as string[]).includes(name))
        report(line.number, `This page does not cover ${name}.`);

    if (line.type === "fence" && !line.fence.language)
      report(line.number, "Name the language of this code block.");
    if (line.type === "text" && /^#\s/.test(line.text))
      report(
        line.number,
        "Start headings at ##. The title comes from the top of the page.",
      );

    if (line.type === "fence" && line.fence.frameworks) {
      if (group[0] && String(group[0].only) !== String(line.only)) endGroup();
      group.push(line);
    } else if (line.type === "fence" || line.text.trim()) endGroup();
  }
  endGroup();
}

function checkLinks(
  docs: Docs,
  page: DocsPage,
  lines: Line[],
  linesOf: (path: string) => Line[],
  report: Report,
) {
  const variants = variantsOf(docs.config).filter((variant) =>
    sidebarOf(docs, variant).some((group) => group.pages.includes(page.path)),
  );
  const nameOf = (variant: { platform?: { name: string }; framework?: Framework }) =>
    variant.framework ? frameworkNames[variant.framework] : variant.platform!.name;
  for (const line of lines) {
    if (line.type !== "text") continue;
    mapLinks(line.text, (target) => {
      if (target.startsWith("/")) {
        report(
          line.number,
          `Link to ${target} with a relative path to the .md file.`,
        );
        return target;
      }
      const link = target.startsWith("#")
        ? { path: page.path, hash: target }
        : resolvePageLink(page.path, target);
      if (!link) {
        if (!/^(https?|mailto):/.test(target))
          report(line.number, `The link to ${target} needs to end in .md.`);
        return target;
      }
      if (!docs.pages.has(link.path)) {
        report(
          line.number,
          `The link to ${target} goes to a page that does not exist.`,
        );
        return target;
      }
      // Platforms with the same framework can share a problem.
      const messages = new Set<string>();
      for (const variant of variants.filter(({ framework }) => appliesTo(line, framework))) {
        const other = findPage(docs, variant, link.path);
        if (!other)
          messages.add(
            `The link to ${target} is broken for ${nameOf(variant)}, which does not have that page.`,
          );
        else if (
          link.hash &&
          !headingIds(linesOf(link.path), other.framework).includes(link.hash.slice(1))
        )
          messages.add(
            `The link to ${target} is broken for ${nameOf(variant)}: no heading has that id.`,
          );
      }
      for (const message of messages) report(line.number, message);
      return target;
    });
  }
}
