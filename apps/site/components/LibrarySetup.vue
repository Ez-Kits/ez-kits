<script setup lang="ts">
import type { Framework } from "@ez-kits/docs-kit/schema";
import { computed, ref, watch } from "vue";
import setups from "@/generated/setups.json";
import CopyButton from "./CopyButton.vue";
import { useDocs } from "./framework";

interface File { name: string; code: string; html: string }
const props = defineProps<{ slug: string; frameworks: Framework[] }>();
const { framework, base } = useDocs(props);
const setup = computed(() => (setups as Record<string, Record<string, { page: string; files: File[] }>>)[props.slug]?.[framework.value]);
const at = ref(0);
watch(framework, () => (at.value = 0));
const file = computed(() => setup.value!.files[at.value]!);
</script>

<template>
  <section v-if="setup?.files.length" class="feature">
    <div class="flex flex-wrap items-end justify-between gap-x-12 gap-y-2">
      <h2 class="title text-[clamp(34px,4.4vw,60px)] leading-[1.02] text-balance">This is all the setup</h2>
      <a :href="`${base}/${setup.page}`" class="inline-flex min-h-11 items-center font-[600]">Follow it step by step</a>
    </div>
    <div class="home-code pane mt-8 overflow-hidden">
      <div class="flex items-center justify-between gap-3 border-b border-line p-2">
        <div role="group" aria-label="File" class="no-native-bar flex min-w-0 gap-1 overflow-x-auto rounded-xl">
          <button
            v-for="(item, index) in setup.files"
            :key="item.name"
            type="button"
            :aria-pressed="at === index"
            class="min-h-11 shrink-0 rounded-xl px-4 font-mono text-[14px] font-medium"
            :class="at === index ? 'bg-ink/12' : 'text-soft'"
            @click="at = index"
          >{{ item.name }}</button>
        </div>
        <CopyButton :text="file.code" class="shrink-0" />
      </div>
      <pre tabindex="0" class="max-h-140 overflow-y-auto"><code v-html="file.html" /></pre>
    </div>
  </section>
</template>
