export interface Device {
  id: string
  team: number
  off: boolean
  last: number
  sync: number
}

export interface Group {
  name: string
  // Позиции в демонстрационном реестре для совместимости со smartbox.groups.v1.
  ids: number[]
}

export interface Sensor {
  name: string
  unit: string
  max: number
}

export interface Registry {
  now: number
  devices: Device[]
  groups: Group[]
  sensors: Sensor[]
  operations: string[]
}

export type Reading = [time: number, value: number | null]
export type Operation = [type: number, start: number, end: number]
export type HistoryData =
  { kind: 'sensor'; points: Reading[] } | { kind: 'journal'; events: Operation[] }
