// Everything the docs pages need in the browser: theme, menus, search.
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

const platformPage = document.querySelector("[data-own-platforms]");
if (platformPage) {
  const own = platformPage.dataset.ownPlatforms.split(" ");
  const everywhere = own.length === platformPage.querySelectorAll("a[data-platform]").length;
  window.showPlatform(platformPage.dataset.platform);
  // A page that every platform has says nothing about the reader's own.
  if (!everywhere) set("ez-platform", platformPage.dataset.platform);
}

const dialog = document.querySelector(".search-dialog");
const input = dialog.querySelector("input");
const results = dialog.querySelector(".search-results");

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

function searchFilters() {
  const platform = platformPage?.dataset.platform ?? get("ez-platform");
  return {
    framework: framework ?? get("ez-framework") ?? "react",
    ...(platform && { platform: { any: [platform, "all"] } }),
  };
}

async function search() {
  const query = input.value.trim();
  if (!pagefind) return;
  if (!query) return results.replaceChildren();
  const found = await pagefind.debouncedSearch(
    query,
    { filters: searchFilters() },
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
  const choices = document.querySelector("details.platforms[open]");
  const chosen = event.target.closest("a[data-platform]");
  if (chosen && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    set("ez-platform", chosen.dataset.platform);
    choices.open = false;
    // This platform has the page too, so only the menu changes.
    if (chosen.pathname === location.pathname) {
      event.preventDefault();
      window.showPlatform(chosen.dataset.platform);
      choices.querySelector("summary").focus();
      return;
    }
  } else if (choices && !choices.contains(event.target)) choices.open = false;
  const opener = event.target.closest("[data-opens]");
  const panel = document.querySelector(".panel.open");
  if (opener) {
    const wanted = document.getElementById(opener.dataset.opens);
    if (panel) closePanel();
    if (panel !== wanted) openPanel(wanted);
  } else if (panel && (!panel.contains(event.target) || event.target.closest("a"))) {
    closePanel();
  }
});

const openerOf = (panel) => document.querySelector(`[data-opens="${panel.id}"]`);

function openPanel(panel) {
  panel.classList.add("open");
  openerOf(panel).setAttribute("aria-expanded", "true");
  panel.focus({ preventScroll: true });
  const current = panel.querySelector('[aria-current="page"]');
  if (current)
    panel.scrollTop =
      current.getBoundingClientRect().top - panel.getBoundingClientRect().top - panel.clientHeight / 2;
}

function closePanel() {
  const panel = document.querySelector(".panel.open");
  panel?.classList.remove("open");
  if (panel) openerOf(panel).setAttribute("aria-expanded", "false");
}

document.addEventListener("keydown", (event) => {
  const panel = document.querySelector(".panel.open");
  const choices = document.querySelector("details.platforms[open]");
  if (event.key === "Escape" && choices) {
    choices.open = false;
    choices.querySelector("summary").focus();
    return;
  }
  if (event.key !== "Escape" || !panel) return;
  closePanel();
  openerOf(panel).focus();
});
// Turning a tablet can bring the menu back beside the page.
window.addEventListener("resize", () => {
  const panel = document.querySelector(".panel.open");
  if (panel && !openerOf(panel).offsetWidth) closePanel();
});
