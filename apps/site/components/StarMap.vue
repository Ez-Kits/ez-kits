<script setup lang="ts">
/** Stars in the order they are added. Joined up, they draw the bolt. */
const points = [[223, 37], [147, 206], [222, 205], [7, 443], [110, 250], [25, 255]] as const;

defineProps<{ stars: number; synced: number }>();
</script>

<template>
  <svg aria-hidden="true" class="star-map" viewBox="-10 10 260 460">
    <image v-if="synced >= points.length" href="/bolt.svg" x="0" y="28" width="230" height="424" />
    <template v-for="(point, index) in points.slice(0, stars)" :key="index">
      <line
        v-if="index > 0"
        :class="{ waiting: index >= synced }"
        :x1="points[index - 1]![0]"
        :y1="points[index - 1]![1]"
        :x2="point[0]"
        :y2="point[1]"
      />
    </template>
    <circle
      v-for="(point, index) in points.slice(0, stars)"
      :key="index"
      :class="{ waiting: index >= synced }"
      :cx="point[0]"
      :cy="point[1]"
      r="8"
    />
  </svg>
</template>
