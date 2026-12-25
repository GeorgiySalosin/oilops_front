<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Device } from '@/api'
import { useRegistryStore } from '@/stores/registry'
import { ago, formatTime } from '@/utils/time'
import AppIcon from './AppIcon.vue'
import ModalDialog from './ModalDialog.vue'
import GroupControls from './GroupControls.vue'

defineProps<{ openGroups: boolean }>()
const store = useRegistryStore()
const search = ref('')
const visible = computed(() => store.filtered(search.value))
const card = ref<Device>()
</script>

<template>
  <section>
    <div class="row pad" id="tools">
      <h2>Смартбоксы</h2>
      <label class="field"
        ><AppIcon name="search" /><input
          id="search"
          v-model="search"
          type="search"
          placeholder="Поиск по ID или номеру бригады"
      /></label>
      <GroupControls v-if="store.admin" :initial-open="openGroups" />
    </div>
    <div class="scroll">
      <table>
        <thead id="columns">
          <tr>
            <th v-if="store.admin" class="narrow" aria-label="Выбор"></th>
            <th>ID смартбокса</th>
            <th>№ бригады</th>
            <th>Статус связи</th>
            <th style="width: 72px"></th>
          </tr>
        </thead>
        <tbody id="list">
          <tr
            v-for="{ device: d, index } in visible"
            :key="d.id"
            tabindex="0"
            :class="{ chosen: store.selected === index }"
            @click="store.selected = index"
            @keydown.enter.self="store.selected = index"
          >
            <td v-if="store.admin" class="narrow" @click.stop>
              <label class="row"
                ><input v-model="store.checks" type="checkbox" :aria-label="d.id" :value="index"
              /></label>
            </td>
            <td>
              <strong>{{ d.id }}</strong>
            </td>
            <td>{{ d.team }}</td>
            <td>
              <span class="connection">
                <span class="badge" :class="{ off: d.off }">{{
                  d.off ? 'Был в сети ' + ago(store.now - d.last) : 'Онлайн'
                }}</span>
                <span class="badge measure" aria-hidden="true">Был в сети 00 дней назад</span>
                <span class="sync-note"
                  >(последняя синхронизация — {{ ago(store.now - d.sync) }})</span
                >
              </span>
            </td>
            <td>
              <button class="icon" title="Карточка устройства" @click.stop="card = d">
                <AppIcon name="info" />
              </button>
            </td>
          </tr>
          <tr v-if="!visible.length">
            <td :colspan="store.admin ? 5 : 4">Смартбоксы не найдены</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ModalDialog v-if="card" :title="card.id" @close="card = undefined">
      <p>
        Бригада № {{ card.team }}
        <span class="badge" :class="{ off: card.off }">{{ card.off ? 'Офлайн' : 'Онлайн' }}</span>
      </p>
      <dl
        v-for="(time, label) in {
          'Последний сеанс связи': card.last,
          'Последняя синхронизация': card.sync,
        }"
        :key="label"
        class="device-time"
      >
        <dt>{{ label }}</dt>
        <dd>
          <strong>{{ formatTime(time) }}</strong
          ><span class="elapsed">({{ ago(store.now - time) }})</span>
        </dd>
      </dl>
      <small>UTC+3</small>
    </ModalDialog>
  </section>
</template>
