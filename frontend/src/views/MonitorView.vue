<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useRegistryStore } from '@/stores/registry'
import AppHeader from '@/components/AppHeader.vue'
import DeviceRegistry from '@/components/DeviceRegistry.vue'
import HistoryPanel from '@/components/HistoryPanel.vue'

const store = useRegistryStore()
const route = useRoute()
let timer: number
async function start() {
  await store.init(route.hash)
}
void start()
onMounted(() => {
  let previous = Date.now()
  timer = window.setInterval(() => {
    const now = Date.now()
    store.now += now - previous
    previous = now
  }, 1000)
})
onUnmounted(() => clearInterval(timer))
</script>
<template>
  <AppHeader />
  <main v-if="store.ready">
    <HistoryPanel :journal="route.hash === '#journal'" />
    <DeviceRegistry :open-groups="route.hash === '#admin'" />
  </main>
  <div v-else-if="store.failed" class="empty" role="alert">
    Не удалось загрузить список устройств
    <button @click="start">Повторить</button>
  </div>
  <div v-else class="empty" role="status">Загрузка устройств…</div>
</template>
