import { computed, ref, shallowRef, watch, onScopeDispose } from 'vue'
import { useRegistryStore } from '@/stores/registry'
import { loadHistory, type HistoryData, type HistoryQuery } from '@/api'
import { day, formatTime } from '@/utils/time'
import { decimal } from '@/utils/csv'

export function useHistory(initialJournal: boolean) {
  const store = useRegistryStore()
  const journal = ref(initialJournal)
  const metric = ref(0)
  const operation = ref(0)
  const from = ref(Date.parse('2026-12-19T09:00:00+03:00'))
  const until = ref(Date.parse('2026-12-19T10:00:00+03:00'))
  const span = computed(() => until.value - from.value)
  const choices = computed(() =>
    journal.value
      ? ['Все типы операций', ...store.operations]
      : store.sensors.map((s) => s.name + ' (' + s.unit + ')'),
  )
  const filter = computed({
    get: () => (journal.value ? operation.value : metric.value),
    set: (value: number) => {
      if (journal.value) operation.value = value
      else metric.value = value
    },
  })
  const validation = computed(() => {
    if (!store.device) return 'Выберите смартбокс для отображения данных'
    if (!(span.value > 0)) return 'Укажите период, в котором начало раньше окончания'
    if (journal.value && span.value > 31 * day)
      return 'Для демонстрации журнала выберите период до 31 дня'
    return ''
  })

  const data = shallowRef<HistoryData>()
  const failed = ref(false)
  const loading = ref(false)
  let controller: AbortController | undefined
  let loaded: HistoryQuery | undefined
  let pending: HistoryQuery | undefined

  // Повторно используем соседние точки при сдвиге без смены масштаба.
  function covers(query: HistoryQuery | undefined, next: HistoryQuery, margin: number) {
    return (
      query &&
      query.id === next.id &&
      query.kind === next.kind &&
      query.filter === next.filter &&
      query.until - query.from === span.value &&
      Math.abs(query.from - next.from) <= span.value * margin
    )
  }

  async function reload() {
    if (validation.value || !store.device) {
      controller?.abort()
      pending = loaded = undefined
      loading.value = false
      data.value = undefined
      return
    }
    const query: HistoryQuery = {
      id: store.device.id,
      kind: journal.value ? 'journal' : 'sensor',
      filter: filter.value,
      from: from.value,
      until: until.value,
    }
    if (covers(pending, query, 0.4)) return
    controller?.abort()
    pending = undefined
    loading.value = false
    failed.value = false
    if (covers(loaded, query, 0.4)) return
    if (!covers(loaded, query, 1)) {
      data.value = undefined
      loaded = undefined
    }
    controller = new AbortController()
    loading.value = true
    const { signal } = controller
    pending = query
    try {
      const result = await loadHistory(query, signal)
      if (signal.aborted) return
      loaded = query
      data.value = result
    } catch {
      if (!signal.aborted) failed.value = true
    } finally {
      if (!signal.aborted) {
        pending = undefined
        loading.value = false
      }
    }
  }
  watch([() => store.device, from, until, journal, filter], reload, { immediate: true })
  onScopeDispose(() => controller?.abort())

  const headers = computed(() =>
    journal.value
      ? ['Тип операции', 'Начало (UTC+3)', 'Окончание (UTC+3)']
      : ['Время (UTC+3)', choices.value[filter.value]!],
  )
  const rows = computed(() => {
    const history = data.value
    if (!history) return []
    if (history.kind === 'sensor') {
      return history.points.flatMap(([t, value]) =>
        value !== null && t >= from.value && t <= until.value
          ? [[formatTime(t), decimal(value)]]
          : [],
      )
    }
    return history.events
      .filter(([, a, b]) => b >= from.value && a <= until.value)
      .map(([i, a, b]) => [store.operations[i]!, formatTime(a), formatTime(b)])
  })
  return {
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
  }
}
