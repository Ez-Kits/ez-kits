<script setup lang="ts">
// A picture of what Sync does. It does not run the library.
import { computed, onBeforeUnmount, ref } from "vue";
import LibraryIntro from "./LibraryIntro.vue";

const start = ["Buy milk", "Book dentist", "Call Linh"];
const more = ["Water the plants", "Pay rent"];
const laptop = ref([...start]);
const phone = ref([...start]);
const online = ref(true);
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
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (online.value) phone.value = [...laptop.value];
  }, 420);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
    <LibraryIntro
      name="Sync"
      href="https://github.com/Ez-Kits/sync"
      link="See Sync on GitHub"
    >A real SQL database in the browser. It works offline, then catches up.</LibraryIntro>
    <div class="flex flex-wrap gap-2.5 pb-1">
      <button type="button" class="pill bg-ink text-ground" @click="add">Add a task</button>
      <button type="button" class="pill pill-quiet" @click="flip">{{ online ? "Go offline" : "Go online" }}</button>
    </div>
  </div>
  <div class="devices mt-[clamp(32px,4vw,56px)]">
    <div class="laptop wallpaper">
      <div class="laptop-app">
        <div class="flex items-baseline justify-between gap-4">
          <h3 class="text-[clamp(20px,2.4vw,32px)] font-[640] tracking-[-0.02em]">Tasks</h3>
          <p aria-live="polite" class="text-[15px] text-soft">{{ waiting > 0 ? `${waiting} waiting to sync` : "All changes synced" }}</p>
        </div>
        <ul class="mt-[clamp(10px,2vw,24px)] text-[clamp(16px,1.6vw,20px)]">
          <li v-for="(task, index) in laptop" :key="task" class="flex items-center justify-between gap-4 border-b border-line py-[clamp(9px,1.25vw,16px)]">
            {{ task }}
            <span v-if="index >= phone.length" class="rounded-full bg-bolt px-3 py-0.5 text-sm font-semibold text-on-bolt">Waiting</span>
          </li>
        </ul>
      </div>
    </div>
    <div class="phone">
      <h3 class="text-[clamp(17px,1.8vw,24px)] font-[640] tracking-[-0.02em]">Tasks</h3>
      <ul class="mt-2 text-[clamp(14px,1.2vw,16px)]">
        <li v-for="(task, index) in phone" :key="task" class="border-b border-line py-[clamp(8px,1vw,13px)]" :class="{ arrive: index >= start.length }">{{ task }}</li>
      </ul>
      <p aria-live="polite" class="mt-auto text-center text-[13px] text-soft">{{ online ? "Up to date" : "Laptop is offline" }}</p>
    </div>
  </div>
</template>
