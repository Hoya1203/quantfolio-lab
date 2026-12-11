import { useEffect, useRef, useState } from 'react'

const integer = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 })

export const PORTFOLIO_COLOR = '#b597ff'
export const ASSET_COLORS = ['#659cf5', '#58c9bf', '#cb8fed', '#e6c475', '#ee9877', '#8a98b2']

export const won = (value: number) => `${integer.format(value)}원`
export const manwon = (value: number) => integer.format(value / 10_000)

export function percent(value: number, signed = false, digits = 2) {
  if (!Number.isFinite(value)) return '산출 불가'
  const rounded = Math.round((Math.abs(value) * 100 + Number.EPSILON) * 10 ** digits) / 10 ** digits
  const sign = rounded === 0 ? '' : value < 0 ? '−' : signed ? '+' : ''
  return `${sign}${rounded.toFixed(digits)}%`
}

export function signClass(value: number) {
  return value > 0 ? 'qv-positive' : value < 0 ? 'qv-negative' : undefined
}

export function useChartSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(760)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const measured = Math.round(element.getBoundingClientRect().width)
      if (measured > 0) setWidth(measured)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, width, height: width < 420 ? 200 : 235 }
}

const precision = (value: number) => value.toFixed(2)

export function linePath(series: number[], x: (i: number) => number, y: (v: number) => number) {
  return series.map((value, i) => `${i === 0 ? 'M' : 'L'}${precision(x(i))} ${precision(y(value))}`).join(' ')
}

export function bandPath(low: number[], high: number[], x: (i: number) => number, y: (v: number) => number) {
  if (!low.length || !high.length) return ''
  const upper = linePath(high, x, y)
  const lower = low.map((_, i) => {
    const j = low.length - 1 - i
    return `L${precision(x(j))} ${precision(y(low[j]))}`
  }).join(' ')
  return `${upper} ${lower} Z`
}

/** Rounded ticks that enclose the plotted data, always including zero. */
export function axisTicks(low: number, high: number, segments = 4) {
  const raw = (high - low || 1) / segments
  const exponent = 10 ** Math.floor(Math.log10(raw))
  const ratio = raw / exponent
  const step = (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 2.5 ? 2.5 : ratio <= 5 ? 5 : 10) * exponent
  const first = Math.floor(low / step + 1e-9)
  const last = Math.ceil(high / step - 1e-9)
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)))
}
