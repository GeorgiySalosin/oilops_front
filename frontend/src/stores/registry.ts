import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { loadRegistry, type Device, type Group, type Sensor } from '@/api'

const groupKey = 'smartbox.groups.v1'

function restoreGroups(defaults: Group[], limit: number): Group[] {
  try {
    const saved = JSON.parse(localStorage.getItem(groupKey) ?? 'null')
    if (
      Array.isArray(saved) &&
      saved.every(
        (g) =>
          typeof g?.name === 'string' &&
          Array.isArray(g.ids) &&
          g.ids.every((id: number) => Number.isInteger(id) && id >= 0 && id < limit),
      )
    )
      return saved
  } catch {
    /* При недоступном хранилище используем группы из API. */
  }
  return defaults
}

export const useRegistryStore = defineStore('registry', () => {
  const devices = shallowRef<Device[]>([])
  const sensors = shallowRef<Sensor[]>([])
  const operations = shallowRef<string[]>([])
  const groups = ref<Group[]>([])
  const checks = ref(new Set<number>())
  const selected = ref<number | null>(null)
  const device = computed(() =>
    selected.value === null ? undefined : devices.value[selected.value],
  )
  const admin = ref(false)
  const now = ref(0)
  const failed = ref(false)
  const ready = ref(false)
  const preferred = ref<Group>()
  const matches = (group: Group) =>
    group.ids.length === checks.value.size && group.ids.every((id) => checks.value.has(id))
  const activeGroup = computed(() =>
    preferred.value && matches(preferred.value) ? preferred.value : groups.value.find(matches),
  )

  function choose(group?: Group) {
    preferred.value = group
    checks.value = new Set(group?.ids)
  }
  function setAdmin(value: boolean) {
    if (admin.value === value) return
    admin.value = value
    choose()
  }
  function filtered(query: string) {
    const q = query.toLowerCase().trim()
    return devices.value
      .map((device, index) => ({ device, index }))
      .filter(
        ({ device }) => device.id.toLowerCase().includes(q) || String(device.team).includes(q),
      )
  }
  function persist() {
    try {
      localStorage.setItem(groupKey, JSON.stringify(groups.value))
      return true
    } catch {
      return false
    }
  }
  function save(group: Group | undefined, name: string, ids: number[]) {
    if (group) {
      const active = activeGroup.value === group
      Object.assign(group, { name, ids })
      if (active) choose(group)
    } else {
      groups.value.push({ name, ids })
      choose(groups.value.at(-1))
    }
    return persist()
  }
  function remove(group: Group) {
    if (activeGroup.value === group) choose()
    groups.value = groups.value.filter((g) => g !== group)
    return persist()
  }

  let requestId = 0
  async function init(hash: string) {
    const id = ++requestId
    failed.value = false
    ready.value = false
    try {
      const data = await loadRegistry()
      if (requestId !== id) return
      devices.value = data.devices
      sensors.value = data.sensors
      operations.value = data.operations
      groups.value = restoreGroups(data.groups, data.devices.length)
      now.value = data.now
      admin.value = hash === '#admin'
      selected.value = ['#admin', '#journal', '#sensor'].includes(hash) ? 1 : null
      choose(admin.value ? groups.value[0] : undefined)
      ready.value = true
    } catch {
      if (requestId === id) failed.value = true
    }
  }
  return {
    devices,
    device,
    sensors,
    operations,
    selected,
    groups,
    checks,
    activeGroup,
    preferred,
    admin,
    now,
    failed,
    ready,
    init,
    filtered,
    setAdmin,
    choose,
    save,
    remove,
  }
})
