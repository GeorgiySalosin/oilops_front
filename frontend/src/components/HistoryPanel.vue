<script setup lang="ts">
import { ref, defineAsyncComponent } from 'vue'
import { useRegistryStore } from '@/stores/registry'
import { useHistory } from '@/composables/useHistory'
import { hour } from '@/utils/time'
import { exportCsv } from '@/utils/csv'
import DateField from './DateField.vue'
import AppIcon from './AppIcon.vue'
import PopupMenu from './PopupMenu.vue'
import HistoryTable from './HistoryTable.vue'
const HistoryChart = defineAsyncComponent(() => import('./HistoryChart.vue'))

const props = defineProps<{ journal: boolean }>()
const store = useRegistryStore()
const {
  journal,
  metric,
  from,
  until,
  span,
  filter,
  choices,
  validation,
  data,
  loading,
  failed,
  reload,
  headers,
  rows,
} = useHistory(props.journal)
const table = ref(false)
const periods = { Час: hour, Сутки: 24 * hour, Неделя: 168 * hour }
function changeRange(start: number, end: number) {
  from.value = start
  until.value = end
}
function download() {
  if (store.device && data.value) exportCsv(store.device.id, headers.value, rows.value)
}
</script>

<template>
  <section>
    <div class="row pad" id="heading">
      <template v-if="store.device">
        <h2>{{ store.device.id }}</h2>
        <span class="muted">Бригада № {{ store.device.team }}</span>
      </template>
      <h2 v-else>Данные смартбокса</h2>
      <span class="push muted">UTC+3</span>
    </div>
    <div class="row pad" id="filters">
      <PopupMenu id="param" :items="choices" :active="filter" @select="filter = $event">{{
        choices[filter]
      }}</PopupMenu>
      <DateField id="from" v-model="from" label="Начало периода" />
      <span class="muted">—</span>
      <DateField id="until" v-model="until" label="Конец периода" />
      <div class="split" id="period">
        <button
          v-for="(duration, label) in periods"
          :key="label"
          :class="{ active: span === duration }"
          :disabled="!Number.isFinite(until)"
          @click="from = until - duration"
        >
          {{ label }}
        </button>
      </div>
      <div class="split push" id="views">
        <button title="График" :class="{ active: !table }" @click="table = false">
          <AppIcon name="chart" />
        </button>
        <button title="Таблица" :class="{ active: table }" @click="table = true">
          <AppIcon name="table" />
        </button>
      </div>
      <button
        id="exportBtn"
        :disabled="!data || !!validation || failed || loading"
        @click="download"
      >
        <AppIcon name="download" />Экспорт
      </button>
    </div>
    <div id="plot">
      <div v-if="validation" class="empty"><AppIcon name="chart" />{{ validation }}</div>
      <div v-else-if="failed" class="empty" role="alert">
        Не удалось загрузить данные<button @click="reload">Повторить</button>
      </div>
      <div v-else-if="!data || (table && loading)" class="empty" role="status">
        Загрузка данных…
      </div>
      <HistoryTable v-else-if="table" :headers="headers" :rows="rows" />
      <HistoryChart
        v-else
        :data="data"
        :sensor="store.sensors[metric]!"
        :operations="store.operations"
        :filter="filter"
        :from="from"
        :until="until"
        @range="changeRange"
      />
    </div>
    <nav class="pad">
      <button id="sensor" :class="{ current: !journal }" @click="journal = false">
        <AppIcon name="pulse" />Показания датчиков
      </button>
      <button id="journal" :class="{ current: journal }" @click="journal = true">
        <AppIcon name="log" />Журнал операций
      </button>
    </nav>
  </section>
</template>
