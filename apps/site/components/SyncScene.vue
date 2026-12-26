<script setup lang="ts">
// A picture of what Sync does. It does not run the library.
import { computed, onBeforeUnmount, ref } from "vue";
import LibraryIntro from "./LibraryIntro.vue";

const start = ["Buy milk", "Book dentist", "Call Linh"];
const more = ["Water the plants", "Pay rent"];
const laptop = ref([...start]);
const phone = ref([...start]);
const online = ref(true);
const sent = ref(0);
const waiting = computed(() => laptop.value.length - phone.value.length);
let timer: ReturnType<typeof setTimeout> | undefined;

function add() {
  const next = more[laptop.value.length - start.length];
  if (!next) {
    laptop.value = [...start];
    phone.value = [...start];
    return;
  }
  laptop.value.push(next);
  if (online.value) send();
}

function flip() {
  online.value = !online.value;
  if (online.value && waiting.value > 0) send();
}

function send() {
  sent.value++;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (online.value) phone.value = [...laptop.value];
  }, 420);
}
onBeforeUnmount(() => clearTimeout(timer));

const device = "min-w-0 flex-1 border border-line bg-code p-[clamp(14px,2vw,22px)] text-[clamp(14px,1.6vw,17px)] shadow-lift";
</script>

<template>
  <div class="flex flex-[1_1_380px] flex-col gap-8">
    <LibraryIntro
      name="Sync"
      status="0.4, API may still change, with React hooks"
      href="https://github.com/Ez-Kits/sync"
      link="See Sync on GitHub"
    >A real SQL database in the browser. It works offline, then catches up.</LibraryIntro>
    <div class="flex flex-wrap gap-3 font-bold">
      <button type="button" class="min-h-12.5 rounded-xl bg-green px-5.5 text-on-green" @click="add">Add a task</button>
      <button type="button" class="min-h-12.5 rounded-xl border border-soft px-5.5" @click="flip">{{ online ? "Go offline" : "Go online" }}</button>
    </div>
  </div>
  <div class="flex min-w-0 flex-[1.25_1_460px] items-center">
    <div :class="device" class="rounded-2xl">
      <h3 class="mb-2 font-bold">Laptop</h3>
      <ul class="min-h-59">
        <li v-for="task in laptop" :key="task" class="border-b border-line py-2.75">{{ task }}</li>
      </ul>
      <p aria-live="polite" class="mt-3 text-sm text-soft">{{ waiting > 0 ? `${waiting} waiting to sync` : "All changes synced" }}</p>
    </div>
    <div aria-hidden="true" class="wire" :class="{ online }"><span v-if="sent" :key="sent" class="spark" /></div>
    <div :class="device" class="rounded-[26px]">
      <h3 class="mb-2 font-bold">Phone</h3>
      <ul class="min-h-59">
        <li v-for="task in phone" :key="task" class="border-b border-line py-2.75">{{ task }}</li>
      </ul>
      <p aria-live="polite" class="mt-3 text-sm text-soft">{{ online ? "Up to date" : "Laptop is offline" }}</p>
    </div>
  </div>
</template>
