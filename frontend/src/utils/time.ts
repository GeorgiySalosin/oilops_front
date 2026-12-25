export const hour = 3600000
export const day = 24 * hour
export const offset = 3 * hour

// Поля datetime-local используют время UTC+3 независимо от настроек компьютера.
export function localTime(t: number) {
  return Number.isFinite(t) ? new Date(t + offset).toISOString().slice(0, 19) : ''
}
export function formatTime(t: number) {
  return localTime(t)
    .replace('T', ' ')
    .replace(/(....)-(..)-(..)/, '$3.$2.$1')
}
export function tickText(t: number, span: number) {
  const date = formatTime(t)
  return span >= 7 * day
    ? date.slice(0, 5) + ' ' + date.slice(11, 16)
    : date.slice(11, span < 720000 ? 19 : 16)
}

const plural = new Intl.PluralRules('ru')
export function ago(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 5) return 'только что'
  if (seconds < 120) return seconds + ' сек назад'
  if (seconds < 7200) return Math.round(seconds / 60) + ' мин назад'
  if (seconds < 172800) return Math.round(seconds / 3600) + ' ч назад'
  const n = Math.round(seconds / 86400)
  const form = plural.select(n)
  return n + ' ' + (form === 'one' ? 'день' : form === 'few' ? 'дня' : 'дней') + ' назад'
}
