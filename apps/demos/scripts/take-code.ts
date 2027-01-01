import type { Block } from "@ez-kits/docs-kit";
import { parseSync } from "vite";

/**
 * Turns a code block into a module without changing what the reader sees: it
 * only adds exports, or wraps code that is not a whole file.
 *
 * - A file keeps its code, and exports everything it declares. The first
 *   component is also the default export.
 * - Statements without a file name or an export become `export default async function`, so
 *   that a demo can run them when someone presses a button. It returns
 *   everything that the block declares, and the last value as `result`.
 * - A piece of an object, or a piece of JSX, becomes the default export.
 */
export function toModule(block: Block): string {
  const { code } = block;
  if (block.language === "vue" || block.language === "svelte") return code;
  const parse = (text: string) => {
    const result = parseSync(`block.${block.language}`, text);
    return result.errors.length === 0 ? result.program.body : undefined;
  };

  const body = parse(code);
  if (!body) {
    const imports = /^(?:\s*import[^;]*;|\s*\/\/[^\n]*\n)*/.exec(code)![0];
    const rest = code.slice(imports.length);
    for (const wrapped of [
      `${imports}\nexport default {\n${rest}\n};\n`,
      `${imports}\nexport default () => (\n${rest}\n);\n`,
    ])
      if (parse(wrapped)) return wrapped;
    throw new Error("This code is not complete enough to run.");
  }

  const [only] = body;
  if (body.length === 1 && only?.type === "ExpressionStatement" && /^JSX/.test(only.expression.type))
    return `export default () => (\n${code.trim().replace(/;$/, "")}\n);\n`;

  const exported = new Set<string>();
  const declared: string[] = [];
  let whole = Boolean(block.file);
  let runs = false;
  for (const node of body) {
    if (/^Export/.test(node.type)) {
      whole = true;
      exported.add(
        node.type === "ExportDefaultDeclaration" ? "default" : node.type,
      );
    }
    if (node.type === "ExportNamedDeclaration")
      for (const name of namesOf(node.declaration)) exported.add(name);
    else declared.push(...namesOf(node));
    if (!/^(Import|Export|Function|Class|TS)/.test(node.type)) runs = true;
  }

  if (!whole && runs) {
    const last = body.findLast((node) => node.type === "ImportDeclaration");
    const at = last?.end ?? 0;
    const end = body.at(-1)!;
    const value = end.type === "ExpressionStatement" && !declared.includes("result");
    return `${code.slice(0, at)}
export default async function run() {
${code.slice(at, value ? end.start : undefined)}
${value ? `const result = await (${code.slice(end.expression.start, end.expression.end)});` : ""}
return { ${[...declared, ...(value ? ["result"] : [])].join(", ")} };
}
`;
  }
  const component = [...exported, ...declared].find((name) =>
    /^[A-Z]\w*$/.test(name) && !/^Export/.test(name) && functionIn(body, name),
  );
  return [
    code,
    declared.length > 0 ? `export { ${declared.join(", ")} };` : "",
    component && !exported.has("default") ? `export default ${component};` : "",
    declared.length === 0 && exported.size === 0 ? "export {};" : "",
    "",
  ].join("\n");
}

type Node = ReturnType<typeof parseSync>["program"]["body"][number];

/** Names of the values that a statement declares. Types have no value. */
function namesOf(node: Node | null | undefined): string[] {
  if (node?.type === "FunctionDeclaration" || node?.type === "ClassDeclaration")
    return node.id ? [node.id.name] : [];
  if (node?.type !== "VariableDeclaration" || node.declare) return [];
  return node.declarations.flatMap(({ id }) => {
    if (id.type === "Identifier") return [id.name];
    if (id.type !== "ObjectPattern") return [];
    return id.properties.flatMap((property) =>
      property.type === "Property" && property.value.type === "Identifier"
        ? [property.value.name]
        : [],
    );
  });
}

const functionIn = (body: Node[], name: string) =>
  body.some((node) => {
    const inner = node.type === "ExportNamedDeclaration" ? node.declaration : node;
    return inner?.type === "FunctionDeclaration" && inner.id?.name === name;
  });
