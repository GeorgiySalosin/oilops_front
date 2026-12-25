<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { useRegistryStore } from '@/stores/registry'
import { sendData, type Group } from '@/api'
import AppIcon from './AppIcon.vue'
import PopupMenu from './PopupMenu.vue'
import ModalDialog from './ModalDialog.vue'

defineProps<{ initialOpen: boolean }>()
const store = useRegistryStore()
const editing = ref<Group>()
const titles = {
  list: 'Группы устройств',
  edit: 'Создать группу',
  remove: 'Удалить группу?',
  send: 'Отправить данные',
  warning: 'Группы устройств',
}
const mode = ref<keyof typeof titles>()
const name = ref('')
const input = ref<HTMLInputElement>()
const draft = ref(new Set<number>())
const query = ref('')
const error = ref('')
const devices = computed(() => store.filtered(query.value))
const sent = ref<number>()
const pending = ref(false)

function edit(group?: Group) {
  editing.value = group
  name.value = group?.name ?? ''
  draft.value = new Set(group?.ids ?? store.checks)
  query.value = ''
  error.value = ''
  mode.value = 'edit'
  nextTick(() => input.value?.focus())
}
function save() {
  const value = name.value.trim()
  if (!value) error.value = 'Введите название группы'
  else if (
    store.groups.some((g) => g !== editing.value && g.name.toLowerCase() === value.toLowerCase())
  )
    error.value = 'Группа с таким названием уже есть'
  else if (draft.value.size) {
    mode.value = store.save(editing.value, value, [...draft.value]) ? undefined : 'warning'
    return
  }
  input.value?.focus()
}
function remove() {
  if (editing.value) mode.value = store.remove(editing.value) ? undefined : 'warning'
}
async function send() {
  pending.value = true
  sent.value = undefined
  mode.value = 'send'
  try {
    const result = await sendData([...store.checks].map((index) => store.devices[index]!.id))
    sent.value = result.count
  } catch {
    sent.value = undefined
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="row push" id="actions">
    <template v-if="store.checks.size">
      <span
        >Выбрано <b>{{ store.checks.size }}</b></span
      >
      <button id="send" class="primary" :disabled="pending" @click="send">
        <AppIcon name="send" />Отправить данные
      </button>
      <button id="create" @click="edit()"><AppIcon name="plus" />Создать группу</button>
    </template>
    <PopupMenu
      id="groups"
      :items="store.groups.map((g) => g.name)"
      :initial-open="initialOpen"
      :active="store.activeGroup ? store.groups.indexOf(store.activeGroup) : -1"
      :commands="['Создать группу', 'Редактировать группы']"
      @select="store.choose(store.groups[$event])"
      @command="$event === 0 ? edit() : (mode = 'list')"
    >
      <AppIcon name="group" />Группы устройств
    </PopupMenu>
  </div>
  <ModalDialog
    v-if="mode"
    :title="mode === 'edit' && editing ? 'Редактировать группу' : titles[mode]"
    @close="mode = undefined"
  >
    <template v-if="mode === 'list'">
      <div id="saved">
        <span v-if="!store.groups.length">Сохранённых групп пока нет</span>
        <button v-for="group in store.groups" :key="group.name" @click="edit(group)">
          {{ group.name }}<small class="push">{{ group.ids.length }} устр.</small>
        </button>
      </div>
      <button id="newGroup" class="primary" @click="edit()">Создать группу</button>
    </template>
    <form v-else-if="mode === 'edit'" id="editor" @submit.prevent="save">
      <label
        >Название группы<input
          id="groupName"
          ref="input"
          v-model="name"
          maxlength="48"
          required
          placeholder="Введите название"
      /></label>
      <div class="row">
        Устройства <strong id="count" class="push">Выбрано {{ draft.size }}</strong>
      </div>
      <input
        v-model="query"
        type="search"
        id="findDevice"
        placeholder="Поиск по ID или номеру бригады"
      />
      <div id="members">
        <label v-for="{ device, index } in devices" :key="device.id" class="row">
          <input v-model="draft" type="checkbox" :value="index" />{{ device.id }}
          <span class="push muted">Бригада № {{ device.team }}</span>
        </label>
        <span v-if="!devices.length">Смартбоксы не найдены</span>
      </div>
      <div id="error" role="alert">{{ error }}</div>
      <div class="row">
        <button v-if="editing" type="button" class="danger" id="remove" @click="mode = 'remove'">
          Удалить
        </button>
        <button type="button" class="push" id="cancel" @click="mode = editing ? 'list' : undefined">
          Отмена
        </button>
        <button class="primary" id="save" :disabled="!draft.size">Сохранить</button>
      </div>
    </form>
    <template v-else-if="mode === 'remove'">
      <p id="confirmName">{{ editing?.name }}</p>
      <p>Устройства останутся в реестре.</p>
      <div class="row">
        <button class="push" id="back" @click="mode = 'edit'">Отмена</button>
        <button class="danger" id="confirmDelete" @click="remove">Удалить группу</button>
      </div>
    </template>
    <template v-else-if="mode === 'send'">
      <p v-if="pending">Обработка запроса…</p>
      <template v-else-if="sent">
        <p>
          Выбрано устройств <b>{{ sent }}</b>
        </p>
        <small>Демонстрационный режим. Данные на устройства не отправляются.</small>
      </template>
      <p v-else role="alert">Не удалось связаться с сервером.</p>
    </template>
    <p v-else>Браузер запретил сохранение. Изменения доступны до перезагрузки страницы.</p>
  </ModalDialog>
</template>
