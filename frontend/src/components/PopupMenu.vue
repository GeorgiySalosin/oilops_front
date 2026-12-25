<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  id: string
  items: string[]
  commands?: string[]
  active?: number
  initialOpen?: boolean
  title?: string
}>()
const emit = defineEmits<{ select: [index: number]; command: [index: number] }>()
const anchor = ref<HTMLButtonElement>()
const menu = ref<HTMLDivElement>()
const open = ref(false)

function close() {
  open.value = false
}
function choose(index: number, command = false) {
  close()
  if (command) emit('command', index)
  else emit('select', index)
}
async function toggle() {
  if (open.value) return close()
  open.value = true
  await nextTick()
  if (!menu.value || !anchor.value) return
  const rect = anchor.value.getBoundingClientRect()
  const el = menu.value
  el.style.left = Math.max(8, props.id === 'param' ? rect.left : rect.right - el.offsetWidth) + 'px'
  el.style.top =
    (rect.bottom + el.offsetHeight + 8 > innerHeight
      ? rect.top - el.offsetHeight - 5
      : rect.bottom + 5) + 'px'
  const current =
    el.querySelector<HTMLButtonElement>('[aria-pressed=true]') ?? el.querySelector('button')
  current?.focus({ preventScroll: true })
  current?.scrollIntoView({ block: 'nearest' })
}
function outside(e: Event) {
  if (
    e.target instanceof Node &&
    !anchor.value?.contains(e.target) &&
    !menu.value?.contains(e.target)
  )
    close()
}
function keyboard(e: KeyboardEvent) {
  if (open.value && e.key === 'Escape') {
    close()
    anchor.value?.focus()
  }
}
onMounted(() => {
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  document.addEventListener('keydown', keyboard)
  window.addEventListener('resize', close)
  if (props.initialOpen) void toggle()
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
  document.removeEventListener('keydown', keyboard)
  window.removeEventListener('resize', close)
})
</script>

<template>
  <button
    ref="anchor"
    :id="id"
    :title="title"
    :class="{ push: id === 'profile' }"
    aria-haspopup="true"
    :aria-expanded="open"
    @click="toggle"
  >
    <slot /><AppIcon name="down" />
  </button>
  <Teleport to="body">
    <div v-if="open" ref="menu" class="menu" id="menu">
      <button
        v-for="(name, i) in items"
        :key="i"
        :aria-pressed="active === i"
        @click="choose(i)"
      >
        {{ name }}
      </button>
      <button
        v-for="(name, i) in commands"
        :key="name"
        class="command"
        @click="choose(i, true)"
      >
        {{ name }}
      </button>
    </div>
  </Teleport>
</template>
