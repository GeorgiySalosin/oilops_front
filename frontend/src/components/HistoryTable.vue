<script setup lang="ts">
import { computed, ref, watch } from 'vue'
const props = defineProps<{ headers: string[]; rows: string[][] }>()
// За месяц в журнале около 20 тысяч строк. В DOM держим только видимую часть с запасом.
const scroll = ref<HTMLDivElement>()
const first = ref(0)
const rowHeight = 40
const end = computed(() => Math.min(first.value + 60, props.rows.length))
function update() {
  first.value = Math.max(0, Math.floor((scroll.value?.scrollTop ?? 0) / rowHeight) - 10)
}
watch(
  () => props.rows,
  () => {
    first.value = 0
    scroll.value?.scrollTo(0, 0)
  },
)
</script>

<template>
  <div ref="scroll" class="scroll" style="height: 100%" @scroll="update">
    <table>
      <thead>
        <tr>
          <th v-for="heading in headers" :key="heading">{{ heading }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="first" :style="{ height: first * rowHeight + 'px' }" aria-hidden="true"></tr>
        <tr v-for="(row, i) in rows.slice(first, end)" :key="first + i">
          <td v-for="(value, j) in row" :key="j">{{ value }}</td>
        </tr>
        <tr
          v-if="end < rows.length"
          :style="{ height: (rows.length - end) * rowHeight + 'px' }"
          aria-hidden="true"
        ></tr>
        <tr v-if="!rows.length">
          <td :colspan="headers.length">Нет данных</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
