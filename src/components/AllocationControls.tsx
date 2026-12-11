import { type CSSProperties } from 'react'
import { ASSETS, type Cycle } from '../engine'
import { COLORS, CYCLES, PRESETS, compact, redistribute } from '../lib/workspace'
import { Icon } from './Icon'

export function AllocationControls({ weights, onWeights, cycle, onCycle }: {
  weights: number[]; onWeights: (w: number[]) => void; cycle: Cycle; onCycle: (v: Cycle) => void
}) {
  const active = PRESETS.find(p => p.weights.every((v, i) => Math.abs(v - weights[i]) < .001))
  return <section className="panel allocation-panel">
    <div className="allocation-top"><div><h2><span className="section-icon"><Icon name="sliders" size={17}/></span>
      자산 배분 설정</h2><p>슬라이더로 비중을 조절하면 분석 결과에 즉시 반영됩니다.</p></div>
      <div className="presets"><span>프리셋</span>{PRESETS.map(p =>
        <button key={p.name} aria-pressed={active?.name === p.name} className={active?.name === p.name ? 'selected' : ''}
          onClick={() => onWeights([...p.weights])}>{p.name}</button>)}</div>
    </div>
    <div className="sliders-grid">{ASSETS.map((name, i) => <label key={name} className="slider-item"
      style={{ '--series': COLORS[i], '--weight': `${weights[i]}%` } as CSSProperties}>
      <span className="slider-label"><i className="asset-dot" style={{ background: COLORS[i] }}/>{name}
        <output>{compact(weights[i])}<small>%</small></output></span>
      <input type="range" min="0" max="100" step="0.1" value={weights[i]} aria-label={`${name} 배분 비중`}
        aria-valuetext={`${compact(weights[i])}퍼센트`} onChange={e => onWeights(redistribute(weights, i, Number(e.target.value)))}/>
    </label>)}</div>
    <div className="allocation-bottom"><div className="sum-note"><Icon name="check" size={14}/><b>합계 100%</b>
      <span>나머지 자산은 비례 조정됩니다.</span></div>
      <label className="cycle-control"><Icon name="refresh" size={13}/>리밸런싱 주기
        <select value={cycle} onChange={e => onCycle(e.target.value as Cycle)}
          aria-label="리밸런싱 주기">{Object.entries(CYCLES).map(([v, s]) => <option key={v} value={v}>{s}</option>)}</select>
      </label></div>
  </section>
}
