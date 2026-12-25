<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'
defineProps<{ title: string }>()
defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog id="card" ref="dialog" aria-labelledby="dialog-title" @close="$emit('close')">
    <div class="row">
      <h2 id="dialog-title">{{ title }}</h2>
      <button class="push icon" aria-label="Закрыть" @click="dialog?.close()">
        <AppIcon name="close" />
      </button>
    </div>
    <slot />
  </dialog>
</template>
