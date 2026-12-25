import express from 'express'
import { fileURLToPath } from 'node:url'
import type { HistoryData } from '../../shared/api.js'
import { hour, journal, readings, registry } from './demo.js'

export const app = express()
app.use(express.json())

app.get('/api/registry', (_req, res) => res.json(registry))

app.get('/api/devices/:id/history', (req, res) => {
  const device = registry.devices.findIndex((d) => d.id === req.params.id)
  if (device < 0) return res.status(404).json({ message: 'Смартбокс не найден' })

  const { kind } = req.query
  const [from, until, filter] = [req.query.from, req.query.until, req.query.filter].map((x) =>
    typeof x === 'string' && x.trim() ? Number(x) : NaN,
  )
  const span = until - from
  const count =
    kind === 'sensor'
      ? registry.sensors.length
      : kind === 'journal'
        ? registry.operations.length + 1
        : 0
  if (
    !Number.isInteger(filter) ||
    filter < 0 ||
    filter >= count ||
    ![from, until].every((t) => Number.isSafeInteger(t) && Math.abs(t) <= 8640000000000000) ||
    span <= 0 ||
    (kind === 'journal' && span > 31 * 24 * hour)
  ) {
    return res.status(400).json({ message: 'Некорректный период или параметр' })
  }

  // Запас по краям позволяет перетаскивать график без запроса на каждом кадре.
  const left = from - span / 2,
    right = until + span / 2
  const data: HistoryData =
    kind === 'journal'
      ? { kind, events: journal(device, filter, left, right) }
      : {
          kind: 'sensor',
          points: readings(device, filter, left, right, Math.ceil(span / hour) * 1000),
        }
  return res.json(data)
})

app.post('/api/send', (req, res) => {
  const ids: unknown = req.body?.ids
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    !ids.every((id) => registry.devices.some((d) => d.id === id))
  ) {
    return res.status(400).json({ message: 'Выберите устройства из реестра' })
  }
  return res.json({ count: new Set(ids).size, simulated: true })
})

app.use(express.static(fileURLToPath(new URL('../../frontend/dist/', import.meta.url))))
