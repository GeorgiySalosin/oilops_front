<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { init, use, graphic, type ECharts, type ComposeOption } from 'echarts/core'
import {
  LineChart,
  CustomChart,
  type LineSeriesOption,
  type CustomSeriesOption,
} from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  type GridComponentOption,
  type TooltipComponentOption,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { HistoryData, Sensor, Operation } from '@/api'
import { decimal } from '@/utils/csv'
import { formatTime, tickText } from '@/utils/time'
import { useChartGestures } from '@/composables/useChartGestures'

use([LineChart, CustomChart, GridComponent, TooltipComponent, CanvasRenderer])
type Options = ComposeOption<
  LineSeriesOption | CustomSeriesOption | GridComponentOption | TooltipComponentOption
>
const props = defineProps<{
  data: HistoryData
  sensor: Sensor
  filter: number
  operations: string[]
  from: number
  until: number
}>()
const emit = defineEmits<{ range: [from: number, until: number] }>()
const element = ref<HTMLDivElement>()
let chart: ECharts | undefined
let resize: ResizeObserver
const leftMargin = () => (props.data.kind === 'sensor' ? 58 : 165)
const { dragging, down, move, up, stop, wheel } = useChartGestures(
  element,
  props,
  leftMargin,
  (a, b) => emit('range', a, b),
)
watch(dragging, (active) => {
  if (active) chart?.dispatchAction({ type: 'hideTip' })
})

const colors = ['#4088df', '#18a596', '#896ad6', '#db9534', '#589f56', '#d86067']
const splitLine = { show: true, lineStyle: { color: '#e1e8f0' } }
const label = { color: '#536981', fontSize: 12, fontFamily: 'Segoe UI, Arial' }
const axes = { axisLine: { show: false }, axisTick: { show: false }, splitLine }
const tooltip: TooltipComponentOption = {
  confine: true,
  backgroundColor: '#152e49',
  borderWidth: 0,
  textStyle: { color: '#fff' },
  renderMode: 'richText',
  transitionDuration: 0,
  axisPointer: { type: 'line', lineStyle: { color: '#7a94b3', type: 'dashed' } },
}

function timeline(events: Operation[]): CustomSeriesOption {
  return {
    type: 'custom',
    clip: true,
    encode: { x: [1, 2], y: 0 },
    data: events.map(([type, start, end]) => [props.filter ? 0 : type, start, end, type]),
    renderItem(_params, api) {
      const lane = Number(api.value(0))
      const start = Number(api.value(1))
      const end = Number(api.value(2))
      const [x, y] = api.coord([start, lane]) as [number, number]
      const style = { fill: colors[Number(api.value(3))] }
      if (start === end) return { type: 'circle', shape: { cx: x, cy: y, r: 5 }, style }
      const width = Math.max(0.6, api.coord([end, lane])[0]! - x)
      const height = Math.min(
        24,
        ((api.getHeight() - 36) / (props.filter ? 1 : props.operations.length)) * 0.58,
      )
      return { type: 'rect', shape: { x, y: y - height / 2, width, height, r: 4 }, style }
    },
  }
}

function options(): Options {
  const { data, operations, sensor, from, until, filter } = props
  const span = until - from
  const base: Options = {
    animation: false,
    grid: {
      left: leftMargin(),
      right: 42,
      top: data.kind === 'journal' ? 6 : 21,
      bottom: 30,
      outerBoundsMode: 'none',
    },
    xAxis: {
      ...axes,
      type: 'value',
      min: from,
      max: until,
      interval: span / 12,
      axisLabel: {
        ...label,
        hideOverlap: true,
        formatter: (value: number) => tickText(value, span),
      },
    },
  }
  if (data.kind === 'journal') {
    return {
      ...base,
      yAxis: {
        ...axes,
        type: 'category',
        inverse: true,
        data: filter ? [operations[filter - 1]!] : operations,
        axisLabel: { ...label, align: 'left', margin: 163, interval: 0 },
      },
      series: timeline(data.events),
      tooltip: {
        ...tooltip,
        trigger: 'item',
        formatter(params) {
          const entry = Array.isArray(params) ? params[0] : params
          const event = entry && data.events[entry.dataIndex]
          if (!event) return ''
          const [type, start, end] = event
          return (
            operations[type] +
            '\n' +
            formatTime(start) +
            (start === end ? '' : ' — ' + formatTime(end).slice(11))
          )
        },
      },
    }
  }
  return {
    ...base,
    yAxis: {
      ...axes,
      type: 'value',
      min: 0,
      max: sensor.max,
      interval: sensor.max / 5,
      name: sensor.unit,
      nameGap: 9,
      nameTextStyle: { ...label, align: 'right', padding: [0, 12, 0, 0] },
      axisLabel: { ...label, margin: 13, formatter: (v: number) => String(v).replace('.', ',') },
    },
    series: {
      type: 'line',
      data: data.points,
      showSymbol: false,
      connectNulls: false,
      lineStyle: { color: '#146bd8', width: 2 },
      itemStyle: { color: '#146bd8' },
      areaStyle: {
        color: new graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#207ee729' },
          { offset: 1, color: '#207ee704' },
        ]),
      },
    },
    tooltip: {
      ...tooltip,
      trigger: 'axis',
      formatter(params) {
        const entry = Array.isArray(params) ? params[0] : params
        const point = entry && data.points[entry.dataIndex]
        if (!point || point[1] === null) return 'Нет данных'
        return formatTime(point[0]) + '\n' + decimal(point[1]) + ' ' + sensor.unit
      },
    },
  }
}
function render() {
  chart?.setOption(options(), { notMerge: true })
}
onMounted(() => {
  chart = init(element.value!)
  render()
  resize = new ResizeObserver(() => chart?.resize())
  resize.observe(element.value!)
})
watch(() => props.data, render)
watch(
  () => props.from,
  () => {
    chart?.setOption({ xAxis: { min: props.from, max: props.until } })
  },
)
onBeforeUnmount(() => {
  resize.disconnect()
  chart?.dispose()
})
</script>

<template>
  <div
    ref="element"
    class="chart"
    :class="{ dragging }"
    :aria-label="data.kind === 'sensor' ? sensor.name : 'Журнал операций'"
    @pointerdown.prevent="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="stop"
    @lostpointercapture="dragging && stop()"
    @wheel.prevent="wheel"
  />
</template>

<style scoped>
.chart {
  height: 100%;
  touch-action: pan-y;
  user-select: none;
}
.chart :deep(canvas) {
  cursor: grab !important;
}
.dragging :deep(canvas) {
  cursor: grabbing !important;
}
</style>
