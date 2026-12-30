<script setup lang="ts">
import type { Framework } from "@ez-kits/docs-kit/schema";
import { HorizontalScrollBar, VerticalScrollBar } from "@ez-kits/scrollbar-vue";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import FeatureText from "./FeatureText.vue";
import { useDocs } from "./framework";

const props = defineProps<{ slug: string; frameworks: Framework[] }>();
const { base } = useDocs(props);
const sky = ref<HTMLElement>();
const strip = ref<HTMLElement>();
const page = ref<HTMLElement>();
const stateBar = ref<{ $el: HTMLElement }>();

const places = [
  ["Vega", 9, 14], ["Altair", 31, 58], ["Deneb", 47, 20], ["Rigel", 63, 70], ["Sirius", 80, 34], ["Polaris", 22, 84], ["Antares", 88, 82],
] as const;
const words = ["Read", "Swipe", "Drag", "Click", "Wheel", "Press End"];

const all = ["Add a line.", "The thumb gets shorter.", "Add one more.", "Still in step.", "Remove some.", "It grows back.", "Remove enough,", "and it is gone."];
const count = ref(7);
const shown = computed(() => all.slice(0, count.value));

/** The attributes that the library sets, read back from the page. */
const states = {
  "data-is-scrollable": "There is more to see",
  "data-is-scrolling": "The content moves",
  "data-is-hovering-track": "The pointer is on the track",
  "data-is-hovering-thumb": "The pointer is on the thumb",
  "data-is-dragging-thumb": "Someone drags the thumb",
};
const on = ref<string[]>([]);
let watcher: MutationObserver | undefined;
onMounted(() => {
  const bar = stateBar.value!.$el;
  const read = () => (on.value = Object.keys(states).filter((name) => bar.hasAttribute(name)));
  watcher = new MutationObserver(read);
  watcher.observe(bar, { attributes: true });
  read();
});
onBeforeUnmount(() => watcher?.disconnect());

const thumb = "h-(--thumb-size) translate-y-(--thumb-offset) min-h-10 rounded-full";
const wide = "h-full w-(--thumb-size) translate-x-(--thumb-offset) min-w-14 rounded-full";
</script>

<template>
  <section class="feature">
    <div class="grid items-end gap-x-16 md:grid-cols-[1.2fr_1fr]">
      <FeatureText title="Up, down and sideways" :href="`${base}/guides/directions`" link="Choose the direction">
        Use one scrollbar or both. Drag either thumb, or scroll the sky with your wheel, trackpad or finger.
      </FeatureText>
    </div>
    <div class="pane relative mt-8 h-[clamp(380px,44vw,560px)] overflow-hidden">
      <div ref="sky" class="no-native-bar absolute inset-0 overflow-auto" tabindex="0" role="region" aria-label="A sky larger than its window">
        <div class="wide-sky">
          <span v-for="[name, left, top] in places" :key="name" class="display" :style="{ left: `${left}%`, top: `${top}%` }"><i class="star-dot" />{{ name }}</span>
        </div>
      </div>
      <VerticalScrollBar :container="sky" class="absolute top-6 right-4 bottom-14 w-3 rounded-full bg-ink/12" :thumb-props="{ class: `${thumb} metal` }" />
      <HorizontalScrollBar :container="sky" class="absolute right-14 bottom-4 left-6 h-3 rounded-full bg-ink/12" :thumb-props="{ class: `${wide} charge` }" />
    </div>
  </section>

  <section class="feature">
    <div class="relative">
      <div aria-hidden="true" class="sky stage flip"><div class="stars" /></div>
      <div class="grid items-end gap-x-16 gap-y-8 md:grid-cols-[1.2fr_1fr]">
        <FeatureText title="Put it where you want it" :href="`${base}/guides/placement`" link="Place it yourself">
          The scrollbar does not have to touch what it scrolls. This one sits up here, and moves the row below.
        </FeatureText>
        <HorizontalScrollBar :container="strip" class="slot mb-4 h-14 w-full overflow-hidden rounded-full p-0" :thumb-props="{ class: `${wide} charge` }" />
      </div>
      <div ref="strip" class="no-native-bar strip" tabindex="0" role="region" aria-label="A row that scrolls sideways">
        <span v-for="word in words" :key="word" class="display">{{ word }}</span>
      </div>
    </div>
  </section>

  <section class="feature grid items-center gap-x-[clamp(32px,6vw,88px)] gap-y-10 md:grid-cols-[1.15fr_1fr]">
    <div class="md:order-2">
      <FeatureText title="It knows what is going on" :href="`${base}/guides/styling#react-to-hover-and-drag`" link="Style each state">
        The thumb follows the content as it grows and shrinks. The track carries an attribute for each state, so your CSS can react without any JavaScript.
      </FeatureText>
      <ul class="mt-5 font-mono text-[clamp(13px,1.2vw,15px)]">
        <li v-for="(meaning, name) in states" :key="name" class="flex items-center gap-3 border-b border-line py-2.5" :class="on.includes(name) ? '' : 'text-soft'">
          <span aria-hidden="true" class="size-3 shrink-0 rounded-full" :class="on.includes(name) ? 'charge' : 'bg-ink/15'" />
          <span>{{ name }}</span><span class="ml-auto hidden font-sans text-soft lg:inline">{{ meaning }}</span>
        </li>
      </ul>
    </div>
    <div>
      <div class="pane relative h-[clamp(330px,33vw,430px)]">
        <div ref="page" class="lines display no-native-bar absolute inset-0 overflow-y-auto py-4 pr-20 pl-[clamp(22px,3vw,40px)] text-[clamp(26px,3vw,38px)] leading-[1.12]" tabindex="0" role="region" aria-label="Content that changes">
          <p v-for="line in shown" :key="line" class="py-3">{{ line }}</p>
        </div>
        <VerticalScrollBar ref="stateBar" :container="page" class="state-bar absolute inset-y-6 right-6 w-5 rounded-full bg-ink/12" :thumb-props="{ class: thumb }" />
      </div>
      <div class="mt-4 flex gap-2.5">
        <button type="button" class="pill bg-bolt text-on-bolt disabled:opacity-40" :disabled="count === all.length" @click="count++">Add a line</button>
        <button type="button" class="pill pill-quiet disabled:opacity-40" :disabled="count === 1" @click="count--">Remove a line</button>
      </div>
    </div>
  </section>
</template>
