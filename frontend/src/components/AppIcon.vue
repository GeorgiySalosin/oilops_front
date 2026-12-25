<script setup lang="ts">
const paths = {
  down: 'M6 9l6 6 6-6',
  chart: 'M3 3v18h18M6 15l5-6 4 4 6-8',
  table: 'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  log: 'M3 5h9v3H3zM9 11h12v3H9zM4 17h11v3H4z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.5',
  group: 'M2 6h8l2 2h10v12H2z',
  plus: 'M5 12h14M12 5v14',
  send: 'M2 10 22 2l-8 20-3-9zM11 13 22 2',
  close: 'M6 6l12 12M6 18 18 6',
}
defineProps<{ name: keyof typeof paths }>()
</script>
<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name]" />
  </svg>
</template>
