import type { Result } from '../engine'
import { pct } from '../lib/workspace'
import { Icon, type IconName } from './Icon'
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const steps = Array.from({ length: 28 }, (_, i) => data[Math.round(i / 27 * (data.length - 1))])
  const low = Math.min(...steps), span = Math.max(...steps) - low || 1
  const points = steps.map((v, i) => `${(i / 27 * 64).toFixed(1)},${(23 - 20 * (v - low) / span).toFixed(1)}`)
  return <svg viewBox="0 0 66 26" className="spark" aria-hidden="true">
    <path d={'M' + points.join('L') + 'L64,26L0,26Z'} fill={color} opacity=".08"/>
    <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round"/>
  </svg>
}
export function Metrics({ result }: { result: Result }) {
  const r = result
  const ratio = (v: number | null) => v == null ? '산출 불가' : v.toFixed(2)
  const vol = r.returns.map((_, i) => {
    const window = r.returns.slice(Math.max(0, i - 11), i + 1)
    const mean = window.reduce((a, b) => a + b, 0) / window.length
    return Math.sqrt(window.reduce((s, v) => s + (v - mean) ** 2, 0) / window.length)
  })
  const cards: { label: string; sub: string; val: string; icon: IconName; cls: string; series?: number[]; color?: string }[] = [
    { label: '누적수익률', sub: '전체 기간 수익률', val: pct(r.total), icon: 'trend', cls: r.total < 0 ? 'loss' : 'gain' },
    { label: '연복리수익률', sub: 'CAGR', val: pct(r.cagr), icon: 'chart', cls: r.cagr < 0 ? 'loss' : 'gain' },
    { label: '연율화 변동성', sub: '연간 표준편차', val: pct(r.vol, 2, false), icon: 'flow', cls: '', series: vol, color: '#e6c475' },
    { label: '샤프지수', sub: '무위험수익률 3%', val: ratio(r.sharpe), icon: 'bars', cls: '' },
    { label: '최대 낙폭', sub: 'MDD', val: pct(r.mdd ? -Math.abs(r.mdd) : 0, 2, false), icon: 'shield',
      cls: r.mdd ? 'loss' : '', series: r.drawdowns, color: 'var(--color-info)' },
    { label: '칼마지수', sub: 'CAGR / |MDD|', val: ratio(r.calmar), icon: 'layers', cls: '' },
  ]
  return <section className="metrics" aria-label="핵심 성과 지표">{cards.map((c, i) =>
    <article className={'metric metric-' + i} key={c.label}>
      <div className="metric-head"><span>{c.label}</span><Icon name={c.icon} size={14}/></div>
      <strong className={'metric-value ' + c.cls}>{c.val}</strong>
      <div className="metric-foot"><span>{c.sub}</span>{c.series && <Sparkline data={c.series} color={c.color!}/>}</div>
    </article>)}</section>
}
