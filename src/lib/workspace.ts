import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { Cycle } from '../engine'
export const COLORS = ['#659cf5', '#58c9bf', '#cb8fed', '#e6c475', '#ee9877', '#8a98b2']
export const DEFAULT = [20, 30, 20, 15, 10, 5]
export const PRESETS = [
  { name: '60/40', weights: [0, 60, 0, 40, 0, 0] },
  { name: '동일비중', weights: Array(6).fill(100 / 6) as number[] },
  { name: '올웨더', weights: [10, 15, 5, 55, 15, 0] },
]
export const CYCLES: Record<Cycle, string> = { none: '없음', monthly: '매월', quarterly: '분기', yearly: '매년' }
export type View = 'dashboard' | 'performance' | 'risk' | 'monte'
export type Settings = { weights: number[]; cycle: Cycle; theme: 'dark' | 'light'; years: number; reinvest: boolean }
const initial: Settings = { weights: DEFAULT, cycle: 'monthly', theme: 'dark', years: 20, reinvest: true }
export const won = (value: number) => Math.round(value).toLocaleString('ko-KR')
export const pct = (value: number, digits = 2, sign = true) => (value > 0 && sign ? '+' : '')
  + (value * 100).toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + '%'
export const compact = (value: number) => Number(value.toFixed(1)).toLocaleString('ko-KR')
export function redistribute(weights: number[], index: number, value: number) {
  const rest = weights.reduce((sum, w, i) => sum + (i === index ? 0 : w), 0)
  const result = weights.map((w, i) => i === index ? value : (100 - value) * (rest > 0 ? w / rest : 0.2))
  // Allocate tenths by largest remainder so adjustable weights always total exactly 100%.
  const parts = result.map(w => Math.floor(w * 10 + 1e-8))
  const order = result.map((w, i) => ({ i, frac: w * 10 - parts[i] })).sort((a, b) => b.frac - a.frac)
  const missing = 1000 - parts.reduce((a, b) => a + b, 0)
  for (let j = 0; j < missing; j++) parts[order[j].i]++
  return parts.map(v => v / 10)
}
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(initial)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  const changed = useRef(false)
  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const r = await api('workspace')
        if (!r.ok) throw new Error()
        const s = await r.json()
        if (!active || changed.current || !s || !Array.isArray(s.weights)) return
        if (s.weights.length === 6 && s.weights.every((x: number) => Number.isFinite(x) && x >= 0 && x <= 100)
          && Math.abs(s.weights.reduce((a: number, b: number) => a + b, 0) - 100) < .01
          && s.cycle in CYCLES && [5, 10, 20].includes(s.years) && ['light', 'dark'].includes(s.theme)) {
          setSettings({ ...s, reinvest: typeof s.reinvest === 'boolean' ? s.reinvest : initial.reinvest })
        }
      } catch { if (active) setMessage('이전 설정을 불러오지 못해 기본 배분으로 시작합니다.') }
      finally { if (active) setReady(true) }
    })()
    return () => { active = false }
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = settings.theme }, [settings.theme])
  useEffect(() => {
    if (!ready || !changed.current) return
    const t = setTimeout(async () => {
      try {
        const r = await api('workspace', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings),
        })
        if (!r.ok) throw new Error()
      } catch { setMessage('설정 저장에 실패했습니다. 현재 분석은 계속 사용할 수 있습니다.') }
    }, 350)
    return () => clearTimeout(t)
  }, [settings, ready])
  const update = (s: Partial<Settings>) => {
    changed.current = true
    setSettings(prev => ({ ...prev, ...s }))
  }
  return { settings, update, message, clearMessage: () => setMessage('') }
}
