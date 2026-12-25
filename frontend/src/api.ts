import type { Registry, HistoryData } from '../../shared/api'
export type { Device, Group, Sensor, HistoryData, Operation, Reading } from '../../shared/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api' + path, init)
  if (!response.ok) throw new Error('Ошибка API ' + response.status)
  return response.json()
}

export function loadRegistry() {
  return request<Registry>('/registry')
}

export interface HistoryQuery {
  id: string
  kind: HistoryData['kind']
  filter: number
  from: number
  until: number
}

export function loadHistory({ id, kind, filter, from, until }: HistoryQuery, signal: AbortSignal) {
  const query = new URLSearchParams({
    kind,
    filter: String(filter),
    from: String(from),
    until: String(until),
  })
  return request<HistoryData>('/devices/' + encodeURIComponent(id) + '/history?' + query, {
    signal,
  })
}

export function sendData(ids: string[]) {
  return request<{ count: number; simulated: true }>('/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  })
}
