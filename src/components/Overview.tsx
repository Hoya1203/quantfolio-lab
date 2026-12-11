import { useState } from 'react'
import { ASSETS, INITIAL, type Result, type MONTHS } from '../engine'
import { Icon } from './Icon'
import { COLORS, compact, pct, won } from '../lib/workspace'
import EquityChart from '../visuals/EquityChart'

export function EquityPanel({ months, result, assets, years, onYears }: {
  months: typeof MONTHS; result: Result; assets: number[][]; years: number; onYears: (n: number) => void
}) {
  const [visible, setVisible] = useState([false, true, false, false, false, false])
  const [selection, setSelection] = useState(false)
  return <section className="panel equity-panel" aria-label="누적 자산곡선">
    <div className="panel-heading"><h2><span className="section-icon"><Icon name="chart" size={17}/></span>누적 자산곡선</h2>
      <div className="range-switch" aria-label="백테스트 기간">{[5, 10, 20].map(n =>
        <button className={n === years ? 'selected' : ''} aria-pressed={n === years} key={n}
          onClick={() => onYears(n)}>{n === 20 ? '전체' : `${n}년`}</button>)}</div>
    </div>
    <div className="equity-summary"><div className="small-label">최종 포트폴리오 평가액</div>
      <div className="final-value"><strong>{won(result.values[result.values.length - 1])}</strong><span>원</span>
        <b className={'change-pill ' + (result.total < 0 ? 'loss' : 'gain')}>
          {result.total < 0 ? '↘' : '↗'} {pct(result.total)}</b></div></div>
    <div className="main-plot"><EquityChart months={months} values={result.values} assetValues={assets} visible={visible}
      drawdowns={result.drawdowns} annual={result.annual} mode="equity" /></div>
    <div className="equity-footer"><div className="legend-row">
      <span className="line-key" style={{ '--series': '#b597ff' } as React.CSSProperties}>포트폴리오</span>
      {visible.map((v, i) => v && <span className="line-key" key={i}
        style={{ '--series': COLORS[i] } as React.CSSProperties}>{ASSETS[i]}</span>)}
      <div className="asset-picker"><button aria-expanded={selection} onClick={() => setSelection(!selection)}>
        <Icon name="plus" size={11}/>비교 자산</button>
        {selection && <><button className="popover-screen" aria-label="비교 자산 선택 닫기" onClick={() => setSelection(false)}/>
          <div className="asset-popover"><b>비교할 자산 선택</b>{ASSETS.map((a, i) => <label key={a}>
            <input type="checkbox" checked={visible[i]}
              onChange={() => setVisible(prev => prev.map((b, j) => j === i ? !b : b))}/>
            <i className="asset-dot" style={{ background: COLORS[i] }}/>{a}</label>)}
            <button onClick={() => setSelection(false)}>선택 완료 <Icon name="check" size={13}/></button>
          </div></>}
      </div>
    </div><span className="initial-value">초기 원금 <b>{won(INITIAL)}원</b></span></div>
  </section>
}
export function AllocationDonut({ weights }: { weights: number[] }) {
  const [hover, setHover] = useState<number | null>(null)
  let cumulative = 0
  return <section className="panel donut-panel">
    <div className="panel-heading"><h2><span className="section-icon"><Icon name="pie" size={17}/></span>자산 배분 현황</h2>
      <span className="micro-tag">{weights.filter(w => w > .001).length}개 자산</span></div>
    <div className="donut-area"><svg viewBox="0 0 200 200" className="donut" role="img" aria-label="자산별 목표 비중 도넛">
      {weights.map((w, i) => {
        const start = cumulative
        cumulative += w
        const gap = w < 99.999 ? Math.min(.64, w / 4) : 0
        return w > 0 && <circle key={i} cx="100" cy="100" r="78" fill="none" stroke={COLORS[i]}
          opacity={hover === null || hover === i ? 1 : .45} strokeWidth={hover === i ? 25 : 22} pathLength="100"
          strokeDasharray={`${w - gap} ${100 - w + gap}`} strokeDashoffset={-start}
          transform="rotate(-90 100 100)" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          <title>{ASSETS[i]} {compact(w)}%</title></circle>
      })}
      <text x="100" y="96" textAnchor="middle" className="donut-amount">{hover === null ? '100' : compact(weights[hover])}
        <tspan className="donut-percent">%</tspan></text>
      <text x="100" y="119" textAnchor="middle" className="donut-label">{hover === null ? '총 배분 비중' : ASSETS[hover]}</text>
    </svg></div>
    <div className="donut-legend">{ASSETS.map((name, i) => <div key={name} onMouseEnter={() => setHover(i)}
      onMouseLeave={() => setHover(null)}><i className="asset-dot" style={{ background: COLORS[i] }}/>
      <span>{name}</span><b>{compact(weights[i])}<small>%</small></b></div>)}</div>
  </section>
}
