import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { once } from 'node:events'
import type { Server } from 'node:http'
import type { HistoryData, Registry } from '../../shared/api.js'
import { app } from '../src/app.js'

let server: Server
let base: string
const from = Date.parse('2026-12-19T09:00:00+03:00')
const hour = 3600000

before(async () => {
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  base = 'http://127.0.0.1:' + address.port + '/api'
})
after(() => server.close())

function history(kind: string, filter: number, span = hour, id = 'SB-1043') {
  return fetch(
    base +
      '/devices/' +
      id +
      '/history?' +
      new URLSearchParams({
        kind,
        filter: String(filter),
        from: String(from),
        until: String(from + span),
      }),
  )
}

test('Состав демонстрационного реестра и группы', async () => {
  const result: Registry = await (await fetch(base + '/registry')).json()
  assert.equal(result.devices.length, 42)
  assert.equal(new Set(result.devices.map((d) => d.id)).size, 42)
  assert.equal(result.sensors.length, 5)
  assert.equal(result.operations.length, 6)
  assert.equal(result.groups.length, 3)
  assert.ok(result.groups.every((group) => group.ids.every((i) => result.devices[i])))
})

test('Показания включают пропуски и запас для прокрутки графика', async () => {
  const result: HistoryData = await (await history('sensor', 0)).json()
  assert.equal(result.kind, 'sensor')
  assert.equal(result.points.length, 7201)
  assert.equal(result.points[0][0], from - hour / 2)
  assert.equal(result.points.at(-1)?.[0], from + 1.5 * hour)
  const visible = result.points.filter(([t]) => t >= from && t <= from + hour)
  assert.equal(visible.filter(([, v]) => v === null).length, 149)
  assert.ok(visible.every(([, v]) => v === null || (v >= 0 && v <= 50)))
})

test('Журнал отсортирован, фильтр остановок возвращает точечные события', async () => {
  const all: HistoryData = await (await history('journal', 0)).json()
  const stops: HistoryData = await (await history('journal', 6)).json()
  assert.equal(all.kind, 'journal')
  assert.equal(stops.kind, 'journal')
  assert.ok(all.events.every(([, start], i) => i === 0 || all.events[i - 1][1] <= start))
  assert.deepEqual(
    stops.events,
    all.events.filter(([type]) => type === 5),
  )
  assert.ok(stops.events.length > 0 && stops.events.every(([, a, b]) => a === b))
})

test('API отклоняет неизвестный ID, неверные фильтры и периоды', async () => {
  assert.equal((await history('sensor', 0, hour, 'SB-0000')).status, 404)
  assert.equal((await history('sensor', 5)).status, 400)
  assert.equal((await history('journal', 0, 0)).status, 400)
  assert.equal((await history('journal', 0, 32 * 24 * hour)).status, 400)
  assert.equal((await history('unknown', 0)).status, 400)
})

test('Отправка имитируется только для непустого списка известных устройств', async () => {
  const send = (ids: string[]) =>
    fetch(base + '/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ids }),
    })
  assert.equal((await send([])).status, 400)
  assert.equal((await send(['unknown'])).status, 400)
  assert.deepEqual(await (await send(['SB-1043', 'SB-1043', 'SB-1044'])).json(), {
    count: 2,
    simulated: true,
  })
})
