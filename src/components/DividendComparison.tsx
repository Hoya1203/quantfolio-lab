import type { Result } from '../engine'
import { pct } from '../lib/workspace'
import { Icon } from './Icon'
import '../styles/dividends.css'

type ComparisonProps = {
  on: Result
  off: Result
  reinvest: boolean
  onToggle: () => void
}

function ComparisonMetric({ label, on, off, reinvest }: {
  label: string; on: number; off: number; reinvest: boolean
}) {
  const delta = Math.round((on - off) * 10_000) / 10_000 || 0
  const direction = delta < 0 ? 'loss' : delta > 0 ? 'gain' : ''
  return <div className="dividend-stat">
    <div className="dividend-stat-head"><span>{label} 차이</span>
      <strong className={direction}>{pct(delta)}p</strong>
    </div>
    <div className="dividend-pair" aria-label={`${label} 재투자 여부별 비교`}>
      <span className={!reinvest ? 'applied' : ''}><small>OFF</small>{pct(off)}</span>
      <Icon name="arrow" size={13}/>
      <span className={reinvest ? 'applied' : ''}><small>ON</small>{pct(on)}</span>
    </div>
  </div>
}

export function DividendComparison({ on, off, reinvest, onToggle }: ComparisonProps) {
  return <section className="panel dividend-panel" aria-labelledby="dividend-title">
    <div className="dividend-setting">
      <div className="dividend-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
          strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="9" cy="8" rx="6" ry="2.5"/>
          <path d="M3 8v4c0 1.4 2.7 2.5 6 2.5m6-6.5v2M3 12v4c0 1.4 2.7 2.5 6 2.5"/>
          <ellipse cx="15.5" cy="13" rx="5.5" ry="2.5"/>
          <path d="M10 13v4c0 1.4 2.5 2.5 5.5 2.5S21 18.4 21 17v-4"/>
        </svg>
      </div>
      <div className="dividend-intro">
        <div className="dividend-overline">DIVIDEND SIMULATION</div>
        <div className="dividend-title-row"><h2 id="dividend-title">배당 재투자</h2>
          <button type="button" role="switch" aria-checked={reinvest} aria-label="배당 재투자"
            aria-describedby="dividend-assumption" className="dividend-switch" onClick={onToggle}>
            <span>{reinvest ? 'ON' : 'OFF'}</span><i aria-hidden="true"/>
          </button>
        </div>
        <p id="dividend-assumption">연 배당률 가정 · 주식 2%, 국채 3.5%, 금·현금 0%</p>
      </div>
    </div>
    <ComparisonMetric label="누적수익률" on={on.total} off={off.total} reinvest={reinvest}/>
    <ComparisonMetric label="CAGR" on={on.cagr} off={off.cagr} reinvest={reinvest}/>
    <p className="dividend-note" aria-live="polite"><Icon name="info" size={13}/>
      <span>{reinvest ? 'ON · 배당금을 같은 자산에 재투자합니다.' : 'OFF · 받은 배당금을 무이자 현금으로 보유합니다.'}
      {' '}두 경우 모두 배당금을 평가액에 포함하며, 차이는 ON − OFF입니다.</span>
    </p>
  </section>
}
