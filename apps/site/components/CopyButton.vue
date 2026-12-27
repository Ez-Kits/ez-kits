<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";

const props = defineProps<{ text: string }>();
const label = ref("Copy");
let timer: ReturnType<typeof setTimeout> | undefined;

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text);
    label.value = "Copied";
  } catch {
    label.value = "Copy failed";
  }
  clearTimeout(timer);
  timer = setTimeout(() => (label.value = "Copy"), 1600);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <button type="button" class="min-h-11 px-4 font-sans text-sm font-semibold text-soft" @click="copy">{{ label }}</button>
</template>
