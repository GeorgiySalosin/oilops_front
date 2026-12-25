<script setup lang="ts">
import { localTime, formatTime, offset } from '@/utils/time'

defineProps<{ id: string; label: string }>()
const time = defineModel<number>({ required: true })

function change(event: Event) {
  time.value = (event.target as HTMLInputElement).valueAsNumber - offset
}
</script>

<template>
  <div class="date">
    <input
      :id="id"
      :aria-label="label"
      type="datetime-local"
      step="1"
      :value="localTime(time)"
      @change="change"
    />
    <span>{{ formatTime(time) || 'Выберите дату' }}</span>
  </div>
</template>
