import type { Check } from "ez-demo/test";

const check: Check = async ({ frame, open }) => {
  for (const engine of ["sql.js", "SQLite WASM", "wa-sqlite", "PGlite"]) {
    await open(engine);
    await frame.locator("[data-open]").waitFor();
    if (await frame.locator("li:not(.empty)").count()) throw new Error(`${engine} started with rows.`);
    await frame.getByRole("button", { name: "Add a todo" }).click();
    await frame.locator("li:not(.empty)").waitFor();
    await frame.getByRole("button", { name: "Reload the demo" }).click();
    await frame.locator("[data-open]").waitFor();
    await frame.locator("li:not(.empty)").waitFor();
  }
};
export default check;
