import type { Registry, Reading, Operation } from '../../shared/api.js'

export const hour = 3600000
const now = Date.parse('2026-12-21T10:09:00+03:00')

export const registry: Registry = {
  now,
  devices: Array.from({ length: 42 }, (_, i) => {
    const off = i % 7 === 2 || i % 9 === 6
    const age = off ? [2100, 22500, 176400, 459000, 10800][i % 5] : 9 + ((i * 37) % 110)
    const last = now - age * 1000
    return {
      id: 'SB-' + (1042 + i),
      team: 101 + ((i * 17 + 11) % 73),
      off,
      last,
      sync: last - 33000 - ((i * 71000) % 240000),
    }
  }),
  groups: [
    { name: 'Северный участок', ids: [0, 2, 3, 5, 10, 12] },
    { name: 'Южный участок', ids: [1, 4, 6, 7, 9] },
    { name: 'Ремонтные бригады', ids: [0, 1, 3, 6] },
  ],
  sensors: [
    { name: 'Вес на крюке', unit: 'тс', max: 50 },
    { name: 'ГК давление', unit: 'кгс/см²', max: 200 },
    { name: 'Топливо уров.1', unit: 'л', max: 500 },
    { name: 'Топливо уров.2', unit: 'л', max: 500 },
    { name: 'Скорость СП', unit: 'м/с', max: 2 },
  ],
  operations: [
    'Спуск инструмента',
    'Подъём инструмента',
    'Свинчивание труб',
    'Работа ключа',
    'Промывка',
    'Остановка',
  ],
}

export function readings(
  device: number,
  metric: number,
  from: number,
  until: number,
  step: number,
) {
  const points: Reading[] = []
  for (let time = Math.ceil(from / step) * step; time <= until; time += step) {
    const s = time / 1000 + device * 49
    const p = ((s % 3600) + 3600) % 3600
    if (p > 1490 && p < 1640) {
      points.push([time, null])
      continue
    }
    const noise = Math.sin(s * 0.59) * 0.009 + Math.cos(s * 0.071) * 0.013
    const value =
      [
        0.51 +
          0.155 * Math.sin(s / 355) +
          0.072 * Math.sin(s / 84) +
          0.1 * Math.tanh(5 * Math.sin(s / 52)) +
          noise,
        0.43 + 0.24 * Math.tanh(Math.sin(s / 97) * 6) + noise * 2,
        0.82 - p / 18000 + noise / 5,
        0.65 - p / 22000 + noise / 6,
        0.65 * Math.abs(Math.sin(s / 78)) + noise + 0.04,
      ][metric] * registry.sensors[metric].max
    points.push([time, Number(value.toFixed(2))])
  }
  return points
}

const intervals = [
  [
    [1, 9],
    [13, 20],
    [24, 31],
    [36, 42],
    [49, 55],
  ],
  [
    [10, 12],
    [32, 35],
    [56, 59],
  ],
  [
    [7, 10],
    [18, 22],
    [29, 32],
    [41, 45],
    [53, 56],
  ],
  [
    [6, 9],
    [17, 20],
    [28, 31],
    [40, 44],
    [52, 55],
  ],
  [
    [2, 6],
    [14, 19],
    [26, 30],
    [37, 40],
    [46, 52],
  ],
  [
    [10, 10],
    [23, 23],
    [35, 35],
    [46, 46],
    [59, 59],
  ],
]

export function journal(device: number, filter: number, from: number, until: number) {
  const events: Operation[] = []
  intervals.forEach((lane, type) => {
    if (filter && filter !== type + 1) return
    for (let h = Math.floor(from / hour) * hour; h <= until; h += hour) {
      for (const [a, b] of lane) {
        const start = h + a * 60000 + (device % 5) * 10000
        const end = start + (b - a) * 60000
        if (end >= from && start <= until) events.push([type, start, end])
      }
    }
  })
  return events.sort((a, b) => a[1] - b[1])
}
