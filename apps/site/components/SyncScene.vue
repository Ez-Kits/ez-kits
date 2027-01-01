<script setup lang="ts">
// A picture of what Ez Sync does. It does not run the library.
import { computed, onBeforeUnmount, ref } from "vue";
import { startOf } from "./framework";
import LibraryIntro from "./LibraryIntro.vue";
import StarMap from "./StarMap.vue";

/** Leaves out the name and the text, for a page that has its own. */
defineProps<{ bare?: boolean }>();
const first = 3;
const all = 6;
const laptop = ref(first);
const phone = ref(first);
const online = ref(true);
const waiting = computed(() => laptop.value - phone.value);
let timer: ReturnType<typeof setTimeout> | undefined;

function add() {
  if (laptop.value === all) {
    clearTimeout(timer);
    laptop.value = first;
    phone.value = first;
    return;
  }
  laptop.value++;
  if (online.value) send();
}

function flip() {
  online.value = !online.value;
  if (online.value && waiting.value > 0) send();
}

function send() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (online.value) phone.value = laptop.value;
  }, 420);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
    <LibraryIntro
      v-if="!bare"
      name="Sync"
      :href="startOf('sync')"
      link="Read the Sync docs"
    >A local-first sync engine. Your app works offline, then catches up.</LibraryIntro>
    <div class="flex flex-wrap gap-2.5 pb-1">
      <button type="button" class="pill bg-bolt text-on-bolt" @click="add">{{ laptop === all ? "Start again" : "Add a star" }}</button>
      <button type="button" class="pill pill-quiet" @click="flip">{{ online ? "Go offline" : "Go online" }}</button>
    </div>
  </div>
  <div class="devices" :class="bare ? 'mt-8' : 'mt-[clamp(32px,4vw,56px)]'">
    <div class="device laptop">
      <StarMap :stars="laptop" :synced="phone" />
      <div class="device-label">
        <p class="display text-[clamp(20px,2.4vw,32px)]">Laptop</p>
        <p aria-live="polite">{{ waiting > 0 ? `${waiting} waiting to sync` : "All changes synced" }}</p>
      </div>
    </div>
    <div class="device phone">
      <StarMap :stars="phone" :synced="phone" />
      <div class="device-label">
        <p class="display text-[clamp(18px,1.9vw,25px)]">Phone</p>
        <p aria-live="polite">{{ online ? "Up to date" : "Laptop is offline" }}</p>
      </div>
    </div>
  </div>
</template>
