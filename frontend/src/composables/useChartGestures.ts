import { onMounted, onUnmounted, ref, type Ref } from 'vue'
import { day } from '@/utils/time'

interface Gesture {
  id: number
  origin: number
  start: number
  span: number
  scale: number
  position: number
  time: number
  speed: number
  coasting: boolean
}

export function useChartGestures(
  element: Ref<HTMLElement | undefined>,
  range: { from: number; until: number },
  leftMargin: () => number,
  change: (from: number, until: number) => void,
) {
  const dragging = ref(false)
  let gesture: Gesture | undefined
  let frame = 0

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    const current = gesture
    gesture = undefined
    dragging.value = false
    if (current && element.value?.hasPointerCapture(current.id))
      element.value.releasePointerCapture(current.id)
  }
  function paint(g: Gesture) {
    const start = Math.round((g.start - (g.position - g.origin) * g.scale) / 1000) * 1000
    change(start, start + g.span)
  }
  function animate(time: number) {
    frame = 0
    const g = gesture
    if (!g) return
    if (g.coasting) {
      const delta = Math.max(0, time - g.time)
      const decay = Math.exp(-delta / 245)
      g.position += g.speed * 245 * (1 - decay)
      g.speed *= decay
      g.time += delta
    }
    paint(g)
    if (g.coasting) {
      if (Math.abs(g.speed) < 0.012) stop()
      else frame = requestAnimationFrame(animate)
    }
  }
  function down(e: PointerEvent) {
    if (!element.value || e.button !== 0 || !e.isPrimary) return
    stop()
    const span = range.until - range.from
    gesture = {
      id: e.pointerId,
      origin: e.clientX,
      start: range.from,
      span,
      scale: span / (element.value.clientWidth - leftMargin() - 42),
      position: e.clientX,
      time: e.timeStamp,
      speed: 0,
      coasting: false,
    }
    element.value.setPointerCapture(e.pointerId)
    dragging.value = true
  }
  function move(e: PointerEvent) {
    const g = gesture
    if (!g || g.coasting || g.id !== e.pointerId) return
    const speed = (e.clientX - g.position) / Math.max(1, e.timeStamp - g.time)
    g.speed = Math.max(-2.6, Math.min(2.6, g.speed * 0.4 + speed * 0.6))
    g.position = e.clientX
    g.time = e.timeStamp
    if (!frame) frame = requestAnimationFrame(animate)
  }
  function up(e: PointerEvent) {
    const g = gesture
    if (!g || g.id !== e.pointerId) return
    dragging.value = false
    g.position = e.clientX
    if (
      e.timeStamp - g.time > 90 ||
      Math.abs(g.position - g.origin) < 4 ||
      Math.abs(g.speed) < 0.04
    ) {
      paint(g)
      stop()
      return
    }
    g.coasting = true
    g.time = performance.now()
    if (!frame) frame = requestAnimationFrame(animate)
  }
  function wheel(e: WheelEvent) {
    stop()
    const rect = element.value!.getBoundingClientRect()
    const ratio = Math.min(
      1,
      Math.max(0, (e.clientX - rect.left - leftMargin()) / (rect.width - leftMargin() - 42)),
    )
    const span = range.until - range.from
    const next = Math.min(7 * day, Math.max(600000, Math.round(span * (e.deltaY > 0 ? 2 : 0.5))))
    if (span === next) return
    const start = Math.round((range.from + (span - next) * ratio) / 60000) * 60000
    change(start, start + next)
  }
  function outside(e: PointerEvent) {
    if (!element.value?.contains(e.target as Node)) stop()
  }
  function escape(e: KeyboardEvent) {
    if (e.key === 'Escape') stop()
  }
  onMounted(() => {
    window.addEventListener('blur', stop)
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', escape)
  })
  onUnmounted(() => {
    stop()
    window.removeEventListener('blur', stop)
    document.removeEventListener('pointerdown', outside, true)
    document.removeEventListener('keydown', escape)
  })
  return { dragging, down, move, up, stop, wheel }
}
