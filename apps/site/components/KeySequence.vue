<script setup lang="ts">
import { HotKeysManagerInstance, registerGlobalHotKeysFromRecord } from "@ez-kits/hot-keys-core";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

/** True once both keys were pressed in order. */
const done = defineModel<boolean>("done", { default: false });
const step = ref(0);
let timer: ReturnType<typeof setTimeout> | undefined;
let stop = () => {};

function press(key: "ctrl" | "k") {
  clearTimeout(timer);
  step.value = key === "ctrl" ? 1 : step.value === 1 ? 2 : 0;
  if (step.value === 1) timer = setTimeout(() => (step.value = 0), 4000);
}

watch(step, (value) => (done.value = value === 2));
watch(done, (value) => {
  if (!value && step.value === 2) step.value = 0;
});

onMounted(() => {
  const manager = new HotKeysManagerInstance({});
  const unregister = registerGlobalHotKeysFromRecord(
    manager,
    { ctrl: () => press("ctrl"), ctrl_k: () => press("k") },
    ",",
  );
  manager.mount();
  stop = () => {
    unregister();
    manager.unmount();
  };
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  stop();
});
</script>

<template>
  <div class="flex items-center gap-[clamp(10px,1.6vw,18px)]">
    <button type="button" class="cap" :class="{ down: step >= 1 }" @click="press('ctrl')"><span class="display">Ctrl</span></button>
    <button type="button" class="cap" :class="{ down: step >= 2 }" @click="press('k')"><span class="display">K</span></button>
  </div>
  <p class="text-[19px] font-[550]" :role="done ? 'status' : undefined">
    {{ ["Press Ctrl, then K.", "Good. Now K.", "That opened search."][step] }}
  </p>
</template>
