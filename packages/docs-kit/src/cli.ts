#!/usr/bin/env node
import { join } from "node:path";
import { checkDocs } from "./check.ts";

const [command, dir = "docs"] = process.argv.slice(2);

if (command !== "check") {
  console.error("Usage: ez-docs check [folder]\n\nThe folder is docs by default.");
  process.exit(2);
}

const problems = await checkDocs(dir);
for (const { file, line, message } of problems)
  console.error(`${join(dir, file)}:${line}  ${message}`);

if (problems.length > 0) {
  console.error(`\nFound ${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`${dir}: no problems found.`);
