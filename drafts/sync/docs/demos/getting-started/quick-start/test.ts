import type { Check } from "ez-demo/test";

const check: Check = async ({ frame, open }) => {
  const count = (wanted: number) =>
    frame.waitForFunction((number) => document.querySelectorAll("li").length === number, wanted);
  await frame.getByRole("button", { name: "Add" }).click();
  await count(1);
  await frame.getByRole("button", { name: "Add" }).click();
  await count(2);
  await frame.getByRole("button", { name: "Reload the demo" }).click();
  await count(2);
  await open("React");
  await count(2);
  await frame.getByRole("button", { name: "Add" }).click();
  await count(3);
  await frame.getByRole("button", { name: "Reload the demo" }).click();
  await count(3);
};
export default check;
