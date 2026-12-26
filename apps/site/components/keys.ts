import { HotKeysManagerInstance } from "@ez-kits/hot-keys-core";
import { onBeforeUnmount, onMounted } from "vue";

/** Runs hot keys while the component is on the page. `add` returns what removes them. */
export function useKeys(add: (manager: HotKeysManagerInstance) => () => void) {
  let stop = () => {};
  onMounted(() => {
    const manager = new HotKeysManagerInstance({});
    const remove = add(manager);
    manager.mount();
    stop = () => {
      remove();
      manager.unmount();
    };
  });
  onBeforeUnmount(() => stop());
}

const eventKeys: Record<string, string> = { ctrl: "Control", cmd: "Meta", shift: "Shift", alt: "Alt" };

/** Sends the key events of a real press. The library hears no difference. */
export function send(step: string, type: "keydown" | "keyup", repeat = false) {
  const target = document.activeElement ?? document.body;
  const keys = step.split("+");
  if (type === "keyup") keys.reverse();
  const held = new Set(type === "keyup" ? keys : []);
  for (const key of keys) {
    if (type === "keyup") held.delete(key);
    else held.add(key);
    target.dispatchEvent(
      new KeyboardEvent(type, {
        key: eventKeys[key] ?? (key === "space" ? " " : key),
        repeat,
        ctrlKey: held.has("ctrl"),
        metaKey: held.has("cmd"),
        shiftKey: held.has("shift"),
        altKey: held.has("alt"),
        bubbles: true,
        cancelable: true,
      }),
    );
  }
}

/** Presses and lets go, for a reader without a keyboard. */
export function tap(hotKey: string) {
  for (const step of hotKey.split("_")) {
    send(step, "keydown");
    send(step, "keyup");
  }
}
