<script setup lang="ts">
import type { Framework } from "@ez-kits/docs-kit/schema";
import { computed, ref, shallowRef } from "vue";
import CopyButton from "./CopyButton.vue";
import FeatureText from "./FeatureText.vue";
import { useDocs } from "./framework";

const props = defineProps<{ slug: string; frameworks: Framework[] }>();
const { framework, base } = useDocs(props);

const demos = [
  { page: "guides/syncing", title: "Lose the connection", text: "Write while sync is stopped, start it, and watch the queue empty." },
  { page: "guides/reading-data", title: "Ask with a live query", text: "Change a row, and every list that shows it updates by itself." },
  { page: "guides/conflict-resolution", title: "Edit the same thing twice", text: "Two devices change one record while apart. You choose the rule." },
  { page: "guides/rejected-writes", title: "Get turned down", text: "The server refuses one write. The rest still go through." },
  { page: "backends/durable-objects", title: "Bring in a second device", text: "A laptop and a phone share one Durable Object over sockets." },
];
const demo = shallowRef(demos[0]!);

const parts = {
  orm: {
    label: "Query with",
    options: {
      drizzle: { name: "Drizzle", packages: ["@ez-kits/sync-client-drizzle-adapter", "drizzle-orm@1.0.0-rc.5"] },
      typeorm: { name: "TypeORM", packages: ["@ez-kits/sync-client-typeorm-adapter", "typeorm", "reflect-metadata"] },
    },
  },
  engine: {
    label: "Store in",
    options: {
      sqljs: { name: "sql.js", packages: ["@ez-kits/sync-client-storage-sqljs", "sql.js"], note: "SQLite, and the easiest to set up." },
      wasm: { name: "SQLite WASM", packages: ["@ez-kits/sync-client-storage-sqlite-wasm", "@sqlite.org/sqlite-wasm"], note: "SQLite that saves only what changed. Right for most apps." },
      wa: { name: "wa-sqlite", packages: ["@ez-kits/sync-client-storage-wa-sqlite", "@journeyapps/wa-sqlite"], note: "SQLite in a file or in IndexedDB, as you choose." },
      pglite: { name: "PGlite", packages: ["@ez-kits/sync-client-storage-pglite", "@electric-sql/pglite"], note: "Postgres, with its types. The largest download." },
    },
  },
  backend: {
    label: "Sync with",
    options: {
      firestore: { name: "Firestore", packages: ["@ez-kits/sync-client-firebase", "firebase"], page: "backends/firestore" },
      realtime: { name: "Realtime Database", packages: ["@ez-kits/sync-client-firebase", "firebase"], page: "backends/realtime-database" },
      durable: { name: "Durable Objects", packages: ["@ez-kits/sync-durable-object"], page: "backends/durable-objects" },
      own: { name: "Your own server", packages: [], page: "backends/custom" },
    },
  },
} as const;
type Option = { name: string; packages: readonly string[]; note?: string; page?: string };
const chosen = ref<Record<keyof typeof parts, string>>({ orm: "drizzle", engine: "wasm", backend: "firestore" });
const option = (part: keyof typeof parts) => (parts[part].options as Record<string, Option>)[chosen.value[part]]!;
const packages = computed(() => ["@ez-kits/sync-client-core", `@ez-kits/sync-client-${framework.value}`, ...option("orm").packages, ...option("engine").packages, ...option("backend").packages]);
const command = computed(() => `npm i ${packages.value.join(" ")}`);

const troubles = [
  ["The tab closes in the middle of a save", "The row and its place in the queue are saved together, or not at all.", "getting-started/concepts#what-happens-when-you-write"],
  ["Ten tabs are open", "They share one database. One tab syncs, and another takes over when it closes.", "getting-started/concepts#many-tabs%2C-one-database"],
  ["The network drops halfway", "The write stays in the queue, and goes again later.", "getting-started/concepts#the-guarantees"],
  ["The server says no", "That record waits, your app hears about it, and everything else keeps syncing.", "guides/rejected-writes"],
  ["Two people edit the same record", "Your rule decides: the last one, the server, or a merge of both.", "guides/conflict-resolution"],
  ["Someone else signs in", "Each user gets a database of their own, so nothing mixes.", "guides/syncing#sign-in-and-sign-out"],
] as const;
const link = (path: string) => `${base.value}/${path}`;
</script>

<template>
  <section class="feature">
    <div class="relative">
      <div aria-hidden="true" class="sky stage flip"><div class="stars" /></div>
      <FeatureText title="Don't take our word for it" :href="link('getting-started/quick-start')" link="Build this yourself">
        That was a picture. This is the published library, with a real SQLite database, running in your browser now. Only the servers are played by this page.
      </FeatureText>
      <div class="mt-8 grid items-start gap-x-8 gap-y-6 md:grid-cols-[1fr_1.7fr]">
        <div role="group" aria-label="Demo" class="grid gap-1">
          <button
            v-for="item in demos"
            :key="item.page"
            type="button"
            :aria-pressed="demo === item"
            class="choice"
            @click="demo = item"
          ><span class="block text-[20px] leading-snug font-[650]">{{ item.title }}</span><span class="mt-1 block leading-normal text-soft">{{ item.text }}</span></button>
        </div>
        <div>
          <iframe :key="demo.page" class="live-demo" :title="`Live demo: ${demo.title}`" :src="`/demos/${slug}/${framework}/${demo.page}`" loading="lazy" />
          <a :href="link(demo.page)" class="mt-2 inline-flex min-h-11 items-center font-[600]">Read the guide with this code</a>
        </div>
      </div>
    </div>
  </section>

  <section class="feature grid gap-x-[clamp(32px,6vw,88px)] gap-y-10 md:grid-cols-[1fr_1.4fr]">
    <FeatureText class="self-start" title="Ready for a bad day" :href="link('getting-started/concepts')" link="Read how it works">
      Copying data between devices is easy until something goes wrong. Ez Sync has an answer for each of these.
    </FeatureText>
    <dl>
      <div v-for="[trouble, answer, page] in troubles" :key="trouble" class="border-b border-line py-5 first:pt-0">
        <dt class="text-[clamp(20px,1.9vw,24px)] leading-snug font-[650]"><a :href="link(page)" class="plain hover:underline">{{ trouble }}</a></dt>
        <dd class="mt-1 max-w-[56ch] text-soft">{{ answer }}</dd>
      </div>
    </dl>
  </section>

  <section class="feature">
    <FeatureText title="Pick your own parts" :href="link('extending/overview')" link="Or write a part yourself">
      Each of these works with all the others. Start with what you know, and add a backend when you need one.
    </FeatureText>
    <div class="pane mt-8 grid md:grid-cols-[1.3fr_1fr]">
      <div class="grid gap-7 p-[clamp(20px,2.6vw,36px)]">
        <fieldset v-for="(part, key) in parts" :key="key">
          <legend class="font-[600]">{{ part.label }}</legend>
          <div class="mt-2.5 flex flex-wrap gap-2">
            <button
              v-for="(item, id) in part.options"
              :key="id"
              type="button"
              :aria-pressed="chosen[key] === id"
              class="min-h-12 rounded-full border px-5 font-[600]"
              :class="chosen[key] === id ? 'border-bolt bg-bolt text-on-bolt' : 'border-line hover:border-soft'"
              @click="chosen[key] = String(id)"
            >{{ item.name }}</button>
          </div>
        </fieldset>
      </div>
      <div class="flex min-w-0 flex-col border-line p-[clamp(20px,2.6vw,36px)] max-md:border-t md:border-l">
        <div class="-mt-2 flex items-center justify-between"><span class="font-[600]">Install</span><CopyButton :text="command" /></div>
        <p class="mt-2 font-mono text-[14px] leading-[1.75] wrap-anywhere"><span class="text-soft">npm i</span><span v-for="name in packages" :key="name" class="block pl-4">{{ name }}</span></p>
        <p class="mt-auto pt-6 text-soft" aria-live="polite">{{ option("engine").note }} <a :href="link(option('backend').page!)">Set up {{ option("backend").name === "Your own server" ? "your own server" : option("backend").name }}</a></p>
      </div>
    </div>
  </section>
</template>
