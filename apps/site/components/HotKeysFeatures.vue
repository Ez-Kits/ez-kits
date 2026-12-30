<script setup lang="ts">
import type { Framework } from "@ez-kits/docs-kit/schema";
import { HotKeyScopeActivator, type HotKeysManagerInstance, registerGlobalHotKeysFromRecord, registerHotKeysFromRecord } from "@ez-kits/hot-keys-core";
import { computed, onBeforeUnmount, ref } from "vue";
import FeatureText from "./FeatureText.vue";
import { useDocs } from "./framework";
import { send, tap, useKeys } from "./keys";
import StarMap from "./StarMap.vue";

const props = defineProps<{ slug: string; frameworks: Framework[] }>();
const { base } = useDocs(props);

// Any keys: the reader's own choice is added to the library, then runs.
const examples = [
  { keys: "b", says: "One key" },
  { keys: "shift+b", says: "Held together" },
  { keys: "g_b", says: "One after the other" },
];
const chosen = ref("shift+b");
const own = ref("");
const recording = ref(false);
const strikes = ref(0);
let manager: HotKeysManagerInstance | undefined;
let removeChosen = () => {};
const steps = computed(() => chosen.value.split("_").map((step) => step.split("+")));
const names: Record<string, string> = { ctrl: "Ctrl", cmd: "Cmd", shift: "Shift", alt: "Alt", space: "Space", arrowup: "Up", arrowdown: "Down", arrowleft: "Left", arrowright: "Right", escape: "Esc" };
const nameOf = (key: string) => names[key] ?? (key.length === 1 ? key.toUpperCase() : key[0]!.toUpperCase() + key.slice(1));

function choose(keys: string) {
  chosen.value = keys;
  strikes.value = 0;
  recording.value = false;
  removeChosen();
  if (manager)
    removeChosen = registerGlobalHotKeysFromRecord(
      manager,
      {
        [keys]: (_keys, event) => {
          event.preventDefault();
          if (!recording.value) strikes.value++;
        },
      },
      ";",
    );
}
function record(event: KeyboardEvent) {
  if (!recording.value || event.repeat) return;
  if (event.key === "Tab") {
    recording.value = false;
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  if (["Control", "Shift", "Alt", "Meta"].includes(event.key)) return;
  // On a Mac, Option changes the letter, so read the key itself.
  const letter = /^Key([A-Z])$/.exec(event.code)?.[1] ?? /^Digit(\d)$/.exec(event.code)?.[1];
  const key = event.key === " " ? "space" : (event.shiftKey && !/^Key/.test(event.code) ? event.key : (letter ?? event.key)).toLowerCase();
  // These two characters join keys in the library's own notation.
  if (key === "+" || key === "_") return;
  own.value = [event.ctrlKey && "ctrl", event.metaKey && "cmd", event.altKey && "alt", event.shiftKey && "shift", key].filter(Boolean).join("+");
  choose(own.value);
}

// Scopes: the same key in two places.
const firstNames = ["Vega", "Altair", "Deneb", "Rigel"];
const list = ref([...firstNames]);
const stars = ref(2);
const active = ref<"names" | "map" | undefined>();
const namesPane = ref<HTMLElement>();
const mapPane = ref<HTMLElement>();

// Typing, and the event that says why a key did nothing.
const field = ref("");
const added = ref(3);
const blocked = ref(false);

// Holding a key.
const place = ref(3);
const last = 11;
const move = (by: number) => (place.value = Math.min(last, Math.max(0, place.value + by)));
let timer = 0;
function hold(key: string) {
  letGo();
  send(key, "keydown");
  timer = window.setInterval(() => send(key, "keydown", true), 110);
  held = key;
}
let held = "";
function letGo() {
  if (!timer) return;
  clearInterval(timer);
  timer = 0;
  send(held, "keyup");
}
onBeforeUnmount(letGo);

useKeys((keys) => {
  manager = keys;
  choose(chosen.value);
  const removers = [
    registerHotKeysFromRecord(keys, "names", { d: () => void (list.value = list.value.length > 1 ? list.value.slice(1) : [...firstNames]) }, ","),
    registerHotKeysFromRecord(keys, "map", { d: () => void (stars.value = (stars.value % 6) + 1) }, ","),
    registerGlobalHotKeysFromRecord(
      keys,
      {
        n: () => void (added.value = (added.value % 9) + 1),
        arrowleft: { repeatable: true, handler: () => move(-1) },
        arrowright: { repeatable: true, handler: () => move(1) },
      },
      ",",
    ),
    keys.on("hot-keys:trigger-error", (info, _event, reason) => {
      if (info.hotKey === "n" && reason.ignoreInput) blocked.value = true;
    }),
    keys.on("scopes:activate", (scope) => (active.value = scope.name as "names" | "map")),
    keys.on("scopes:deactivate", () => (active.value = undefined)),
    ...([["names", namesPane], ["map", mapPane]] as const).map(([scopeName, pane]) =>
      new HotKeyScopeActivator(keys, { scopeName, triggers: ["focus"], getActivatorElement: () => pane.value }).mount(),
    ),
  ];
  return () => {
    removeChosen();
    for (const remove of removers) remove();
  };
});
/** Pressing the key on screen keeps the focus, and so the scope, where it is. */
function pressD() {
  if (!active.value) mapPane.value?.focus({ preventScroll: true });
  tap("d");
}
</script>

<template>
  <section class="feature grid items-center gap-x-[clamp(32px,6vw,88px)] gap-y-10 md:grid-cols-[1fr_1.25fr]">
    <div>
      <FeatureText title="Write keys the way you say them" :href="`${base}/guides/global`" link="See how to name keys">
        A plus holds keys together. An underscore puts one after the other. Pick one, or record your own, and the library runs it.
      </FeatureText>
      <div role="group" aria-label="Hot key to try" class="mt-6 grid max-w-105 gap-2">
        <button
          v-for="example in examples"
          :key="example.keys"
          type="button"
          :aria-pressed="chosen === example.keys"
          class="pane flex min-h-14 items-center justify-between rounded-2xl px-5"
          @click="choose(example.keys)"
        ><code class="font-mono text-[17px] font-medium">{{ example.keys }}</code><span class="text-soft">{{ example.says }}</span></button>
        <button
          type="button"
          :aria-pressed="recording || chosen === own"
          class="pane keyboard-only flex min-h-14 items-center justify-between rounded-2xl px-5"
          @click="recording = true"
          @keydown="record"
          @blur="recording = false"
        ><code class="font-mono text-[17px] font-medium">{{ own || "yours" }}</code><span class="text-soft">{{ recording ? "Press the keys now" : "Record your own" }}</span></button>
      </div>
    </div>
    <div class="pane relative flex min-h-[clamp(380px,38vw,480px)] flex-col justify-between overflow-hidden p-[clamp(20px,2.6vw,36px)]" :class="{ struck: strikes }">
      <img :key="strikes" src="/bolt.svg" alt="" width="230" height="424" class="bolt-mark" :class="{ lit: strikes }">
      <p class="relative text-[19px] font-[550]" role="status">{{ strikes ? `Ran ${strikes === 1 ? "once" : `${strikes} times`}` : "Press the keys, on your keyboard or here" }}</p>
      <button type="button" class="caps relative" @click="tap(chosen)">
        <span class="sr-only">Press</span>
        <template v-for="(step, index) in steps" :key="index">
          <span v-if="index > 0" class="self-center text-[17px] text-soft">then</span>
          <template v-for="(key, part) in step" :key="key">
            <span v-if="part > 0" class="sr-only">and</span>
            <span class="cap mid" :class="{ charged: strikes }"><span class="display">{{ nameOf(key) }}</span></span>
          </template>
        </template>
      </button>
    </div>
  </section>

  <section class="feature">
    <div class="relative">
      <div aria-hidden="true" class="sky stage flip"><div class="stars" /></div>
      <FeatureText title="One key, two jobs" :href="`${base}/guides/scopes`" link="Learn about scopes">
        A scope belongs to one part of your app. The same key does what makes sense there, and nothing anywhere else.
      </FeatureText>
      <div class="mt-8 grid gap-4 md:grid-cols-[1fr_1.5fr]">
        <div ref="namesPane" tabindex="0" role="group" aria-label="Names. D removes the first one." class="pane scope" :class="{ struck: active === 'names' }">
          <p class="scope-says"><kbd>D</kbd> removes the first name</p>
          <ul class="display mt-5 text-[clamp(30px,3.6vw,48px)] leading-[1.16]">
            <li v-for="(name, index) in list" :key="name" :class="index === 0 ? '' : 'opacity-45'">{{ name }}</li>
          </ul>
        </div>
        <div ref="mapPane" tabindex="0" role="group" aria-label="Star map. D draws a star." class="pane scope" :class="{ struck: active === 'map' }">
          <p class="scope-says"><kbd>D</kbd> draws the next star</p>
          <StarMap :stars="stars" :synced="stars" class="absolute inset-y-6 right-[8%] h-[calc(100%-48px)] w-[62%]" />
        </div>
      </div>
      <div class="keys-over relative flex flex-wrap items-end gap-x-9 gap-y-5">
        <button type="button" class="cap mid" @pointerdown.prevent @click="pressD"><span class="display">D</span></button>
        <p class="text-[19px] font-[550]" role="status">{{ active === "names" ? "The names are active." : active === "map" ? "The star map is active." : "Select a side, then press D." }}</p>
      </div>
    </div>
  </section>

  <section class="feature grid gap-x-[clamp(32px,6vw,88px)] gap-y-[clamp(80px,10vw,120px)] md:grid-cols-[1.25fr_1fr]">
    <div>
      <FeatureText title="Quiet while people type" :href="`${base}/guides/options#run-while-typing`" link="Change it for one hot key">
        N adds a star here. In the field, it is only a letter. An event tells your app why nothing ran.
      </FeatureText>
      <div class="pane mt-8 p-[clamp(20px,2.4vw,30px)]">
        <div class="flex min-h-14 flex-wrap items-center gap-3" role="img" :aria-label="`${added} stars`">
          <span v-for="star in added" :key="star" class="star-dot" />
        </div>
        <label class="mt-5 block text-soft">Name of the star
          <input v-model="field" autocomplete="off" placeholder="Try naming it Nunki" class="field" @input="field === '' && (blocked = false)">
        </label>
        <div class="mt-5 flex min-h-12 flex-wrap items-center justify-between gap-3">
          <p class="text-soft" aria-live="polite">{{ blocked ? "Someone was typing, so N did not run." : "Now press N outside the field." }}</p>
          <button type="button" class="pill pill-quiet" @click="tap('n')">Press N</button>
        </div>
      </div>
    </div>
    <div>
      <FeatureText title="Hold it to keep going" :href="`${base}/guides/options#run-again-while-held-down`" link="Let a hot key repeat">
        A hot key runs once for each press. Turn on repeat for the ones that move things.
      </FeatureText>
      <div class="pane mt-8 overflow-hidden p-[clamp(20px,2.4vw,30px)]">
        <div class="orbit" :style="{ '--at': place / last }"><span class="orbit-line" /><span class="orbit-arm"><span class="orbit-ball" /></span></div>
        <div class="mt-8 flex justify-center gap-4">
          <button
            v-for="[key, name] in ([['arrowleft', 'Left'], ['arrowright', 'Right']] as const)"
            :key="key"
            type="button"
            class="cap mid touch-none select-none"
            @pointerdown.prevent="hold(key)"
            @pointerup="letGo"
            @pointerleave="letGo"
            @pointercancel="letGo"
            @contextmenu.prevent
          ><span class="display">{{ name }}</span></button>
        </div>
      </div>
    </div>
  </section>
</template>
