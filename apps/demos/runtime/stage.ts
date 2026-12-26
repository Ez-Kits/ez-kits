/**
 * What a demo is made of, for every library and framework. A demo's own file
 * says what to do with the guide's code. This file only shows it.
 */
import "./stage.css";

export interface Tab {
  /** Usually the heading in the guide. */
  title: string;
  /** What to do, in one or two short sentences. */
  hint: string;
  /** Runs the guide's code. May return a function that cleans up. */
  run: (stage: Stage) => unknown;
}
export interface Demo {
  tabs: Tab[];
  /**
   * Loads the page again for each tab, for code that may run only once, such as
   * a module that opens a database.
   */
  fresh?: boolean;
}
// biome-ignore lint/suspicious/noExplicitAny: each framework has its own type.
type AnyComponent = any;
type Mount = (components: AnyComponent[], target: Element) => () => void;

export const defineDemo = (demo: Demo) => demo;

/** Gives the guide's code the things that a real app has, such as `save()`. */
export function pretend(values: Record<string, unknown>) {
  Object.assign(globalThis, values);
}

export function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  text = "",
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

const eventKeys: Record<string, string> = {
  ctrl: "Control",
  cmd: "Meta",
  escape: "Escape",
  arrowdown: "ArrowDown",
};
const names: Record<string, string> = {
  ctrl: "Ctrl",
  cmd: "Cmd",
  escape: "Esc",
  arrowdown: "Down",
};

export class Stage {
  private readonly cleanups: (() => void)[] = [];
  private word: HTMLElement | undefined;
  private readonly mountAll: Mount;
  /** Where everything of this tab goes. */
  readonly root: HTMLElement;
  stopped = false;

  constructor(root: HTMLElement, mountAll: Mount) {
    this.root = root;
    this.mountAll = mountAll;
  }

  onStop(cleanup: () => void) {
    this.cleanups.push(cleanup);
  }
  stop() {
    this.stopped = true;
    for (const cleanup of this.cleanups.reverse()) cleanup();
  }

  /** Shows components of the guide, under one provider. */
  mount(components: AnyComponent | AnyComponent[], className = "") {
    const target = this.add(make("div", `mounted ${className}`));
    const unmount = this.mountAll([components].flat(), target);
    this.onStop(unmount);
    return target;
  }

  add<T extends HTMLElement>(element: T, to: Element = this.root): T {
    to.append(element);
    return element;
  }
  row() {
    return this.add(make("div", "row"));
  }

  /** The large line that says what just happened. */
  say(text: string) {
    this.word ??= this.add(make("p", "word"));
    this.word.role = "status";
    this.word.textContent = text;
    this.word.classList.remove("lit");
    void this.word.offsetWidth;
    this.word.classList.add("lit");
  }

  button(text: string, onClick: () => unknown, to?: Element) {
    const button = make("button", "pill", text);
    button.type = "button";
    button.addEventListener("click", () => void onClick());
    return this.add(button, to);
  }

  field(label: string, value = "") {
    const wrap = this.add(make("label", "field", label));
    const input = this.add(make("input"), wrap);
    input.value = value;
    return input;
  }

  /**
   * Keys to press, written as the library writes them. They also work with a
   * tap, for readers without a keyboard.
   */
  keys(hotKey: string, { hold = false } = {}) {
    const row = this.add(make("div", "keys"));
    const steps = hotKey.split("_").map((step) => step.split("+"));
    const caps = steps.map((step, index) => {
      if (index > 0) this.add(make("span", "then", "then"), row);
      return step.map((key) => {
        const cap = make("button", "cap");
        cap.type = "button";
        cap.append(make("span", "", names[key] ?? key.toUpperCase()));
        cap.dataset.key = (eventKeys[key] ?? key).toLowerCase();
        // Keep the focus where it is, as a real key does.
        cap.addEventListener("pointerdown", (event) => event.preventDefault());
        return this.add(cap, row);
      });
    });
    steps.forEach((step, index) => {
      for (const cap of caps[index]!) {
        if (hold) {
          let timer = 0;
          const release = () => {
            if (!timer) return;
            clearInterval(timer);
            timer = 0;
            press(step, "keyup");
          };
          cap.addEventListener("pointerdown", () => {
            press(step, "keydown");
            timer = window.setInterval(() => press(step, "keydown", true), 120);
          });
          for (const name of ["pointerup", "pointerleave", "pointercancel"])
            cap.addEventListener(name, release);
          this.onStop(release);
        } else
          cap.addEventListener("click", () => {
            press(step, "keydown");
            setTimeout(() => press(step, "keyup"), 140);
          });
      }
    });
    const show = (event: KeyboardEvent) => {
      for (const cap of caps.flat())
        if (cap.dataset.key === event.key.toLowerCase())
          cap.classList.toggle("down", event.type === "keydown");
    };
    const lift = () => {
      for (const cap of caps.flat()) cap.classList.remove("down");
    };
    // The page hears keys only after a click, so letting go can go unheard.
    addEventListener("keydown", show, true);
    addEventListener("keyup", show, true);
    addEventListener("blur", lift);
    this.onStop(() => {
      removeEventListener("keydown", show, true);
      removeEventListener("keyup", show, true);
      removeEventListener("blur", lift);
    });
    return row;
  }

  /** A titled list, such as the rows on one device. */
  list(title: string, empty = "Nothing yet") {
    const pane = make("section", "pane");
    const group =
      this.root.lastElementChild?.classList.contains("panes")
        ? this.root.lastElementChild
        : this.add(make("div", "panes"));
    this.add(pane, group);
    this.add(make("h2", "", title), pane);
    const items = this.add(make("ul"), pane);
    const show = (rows: (string | HTMLElement)[]) =>
      items.replaceChildren(
        ...(rows.length > 0
          ? rows.map((row) => {
              const item = make("li");
              item.append(row);
              return item;
            })
          : [make("li", "empty", empty)]),
      );
    show([]);
    const kept: string[] = [];
    return {
      pane,
      show,
      /** Adds a line at the top, and keeps the last few. */
      log(text: string) {
        kept.unshift(text);
        show(kept.slice(0, 6));
      },
    };
  }

  /** Shows what the guide's code writes to the console. */
  console(title = "Console") {
    const list = this.list(title, "Empty");
    const before = console.log;
    console.log = (...values: unknown[]) => {
      before(...values);
      list.log(
        values
          .map((value) => (typeof value === "string" ? value : JSON.stringify(value)))
          .join(" "),
      );
    };
    this.onStop(() => {
      console.log = before;
    });
    return list;
  }
}

function press(keys: string[], type: "keydown" | "keyup", repeat = false) {
  const target = document.activeElement ?? document.body;
  const held = new Set<string>();
  const send = (key: string) =>
    target.dispatchEvent(
      new KeyboardEvent(type, {
        key: eventKeys[key] ?? key,
        repeat,
        ctrlKey: held.has("ctrl"),
        metaKey: held.has("cmd"),
        bubbles: true,
        cancelable: true,
      }),
    );
  if (type === "keyup") return [...keys].reverse().forEach(send);
  for (const key of keys) {
    held.add(key);
    send(key);
  }
}

/** Called by the page of every demo. */
export async function start(mount: Mount, load: () => Promise<{ default: Demo }>) {
  followTheme();
  const body = document.body;
  const fail = (error: unknown) => {
    const text = error instanceof Error ? error.message : String(error);
    body.dataset.failed = text;
    const old = body.querySelector(".failed");
    const box = make("p", "failed", `This demo stopped: ${text}`);
    box.role = "alert";
    old ? old.replaceWith(box) : body.prepend(box);
    console.error(error);
  };
  addEventListener("error", (event) => fail(event.error ?? event.message));
  addEventListener("unhandledrejection", (event) => fail(event.reason));

  const { tabs, fresh = false } = (await load()).default;
  const asked = new URLSearchParams(location.search).get("tab");
  const nav = make("div", "tabs");
  nav.role = "group";
  nav.ariaLabel = "Examples";
  const hint = make("p", "hint");
  const root = make("div", "stage");
  if (tabs.length > 1) body.append(nav);
  body.append(hint, root);

  let current: Stage | undefined;
  const open = async (tab: Tab) => {
    current?.stop();
    root.replaceChildren();
    hint.textContent = tab.hint;
    for (const button of nav.children)
      button.ariaPressed = String(button.textContent === tab.title);
    delete body.dataset.ready;
    const stage = new Stage(root, mount);
    current = stage;
    try {
      const cleanup = await tab.run(stage);
      if (typeof cleanup === "function")
        stage.stopped ? cleanup() : stage.onStop(() => void cleanup());
    } catch (error) {
      if (!stage.stopped) fail(error);
    }
    if (!stage.stopped) body.dataset.ready = tab.title;
  };
  for (const tab of tabs) {
    const button = make("button", "", tab.title);
    button.type = "button";
    button.addEventListener("click", () => {
      if (fresh) location.replace(`?tab=${encodeURIComponent(tab.title)}`);
      else void open(tab);
    });
    nav.append(button);
  }
  await open(tabs.find((tab) => tab.title === asked) ?? tabs[0]!);
}

/** The demo sits in a frame, which grows with it and shares the page's theme. */
function followTheme() {
  const frame = window.frameElement as HTMLElement | null;
  const root = document.documentElement;
  if (frame)
    new ResizeObserver(() => {
      frame.style.height = `${Math.ceil(document.body.getBoundingClientRect().height)}px`;
    }).observe(document.body);
  addEventListener("storage", ({ key, newValue }) => {
    if (key === "ez-theme" && newValue) root.dataset.theme = newValue;
  });
}
