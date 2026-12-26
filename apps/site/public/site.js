// Everything the docs pages need in the browser: theme, menu, search.
const root = document.documentElement;
const get = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const set = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse. The choice then lasts for this page only.
  }
};

const framework = document.querySelector("[data-framework]")?.dataset.framework;
if (framework) set("ez-framework", framework);

const dialog = document.querySelector(".search-dialog");
const input = dialog.querySelector("input");
const results = dialog.querySelector(".search-results");
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
if (isMac)
  for (const keys of document.querySelectorAll("[data-search-keys]"))
    keys.textContent = "⌘ K";

let pagefind;
async function openSearch() {
  if (dialog.open) return;
  dialog.showModal();
  input.select();
  try {
    pagefind ??= await import("/pagefind/pagefind.js");
  } catch {
    say("Search needs a finished build. Run pnpm build first.");
  }
}

function say(text) {
  const message = document.createElement("p");
  message.className = "p-3.5 text-soft";
  message.textContent = text;
  results.replaceChildren(message);
}

async function search() {
  const query = input.value.trim();
  if (!pagefind) return;
  if (!query) return results.replaceChildren();
  const found = await pagefind.debouncedSearch(
    query,
    { filters: { framework: framework ?? get("ez-framework") ?? "react" } },
    120,
  );
  // Null means that a newer search has started.
  if (!found || query !== input.value.trim()) return;
  const pages = await Promise.all(
    found.results.slice(0, 8).map((result) => result.data()),
  );
  if (query !== input.value.trim()) return;
  if (pages.length === 0) return say(`Nothing matches “${query}”.`);
  results.replaceChildren(
    ...pages.map((page, index) => {
      const link = document.createElement("a");
      const title = document.createElement("strong");
      const excerpt = document.createElement("span");
      link.href = page.url.replace(/\.html$/, "");
      title.textContent = page.meta.title;
      excerpt.innerHTML = page.excerpt;
      link.append(title, excerpt);
      if (index === 0) link.setAttribute("aria-selected", "true");
      return link;
    }),
  );
}

function move(by) {
  const links = [...results.querySelectorAll("a")];
  const at = links.findIndex((link) => link.ariaSelected === "true");
  const next = links[(at + by + links.length) % links.length];
  links[at]?.removeAttribute("aria-selected");
  next?.setAttribute("aria-selected", "true");
  next?.scrollIntoView({ block: "nearest" });
}

input.addEventListener("input", search);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog || event.target.closest("[data-close-search], a"))
    dialog.close();
});
dialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown") move(1);
  else if (event.key === "ArrowUp") move(-1);
  else if (event.key === "Enter" && event.target === input)
    results.querySelector('[aria-selected="true"]')?.click();
  else return;
  if (event.target === input) event.preventDefault();
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openSearch();
  }
});

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-open-search]")) openSearch();
  if (event.target.closest("[data-toggle-theme]")) {
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = theme;
    set("ez-theme", theme);
  }
  const menu = event.target.closest("[data-toggle-menu]");
  if (menu) {
    const open = document.querySelector(".side").classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  }
});
