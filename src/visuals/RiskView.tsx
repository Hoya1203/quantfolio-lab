import { useMemo } from 'react'
import { ASSETS, correlation, tailRisk } from '../engine'
import type { MONTHS, Result } from '../engine'
import AnalysisPanel from './AnalysisPanel'
import { percent, signClass } from './chartUtils'

const SHORT_NAMES = ['KOSPI', 'S&P', '나스닥', '국채', '금', '현금']
const scenarios = [
  { label: '글로벌 금융위기', from: '2008-01', to: '2008-12' },
  { label: '코로나19 급락·회복', from: '2020-01', to: '2020-12' },
  { label: '주식·채권 동반 하락', from: '2022-01', to: '2022-12' },
]

function periodImpact(months: typeof MONTHS, returns: number[], from: string, to: string) {
  // Return and drawdown both start from the balance immediately before the first month.
  let balance = 1
  let peak = 1
  let mdd = 0
  let count = 0
  months.forEach(({ date }, i) => {
    if (date < from || date > to || !Number.isFinite(returns[i])) return
    count++
    balance *= 1 + returns[i]
    peak = Math.max(peak, balance)
    mdd = Math.min(mdd, balance / peak - 1)
  })
  return count > 0 ? { total: balance - 1, mdd } : null
}

function heatBackground(value: number) {
  if (!Number.isFinite(value)) return 'var(--qv-panel-alt)'
  const strength = Math.min(1, Math.abs(value))
  const hue = value < 0 ? '#5d9bf9' : '#a082ec'
  return `color-mix(in srgb, ${hue} ${Math.round(5 + strength * 36)}%, var(--qv-panel-alt))`
}

function coefficientLabel(value: number) {
  if (!Number.isFinite(value)) return '—'
  const rounded = Math.round(value * 100) / 100
  return rounded < 0 ? `−${Math.abs(rounded).toFixed(2)}` : rounded.toFixed(2)
}

export default function RiskView({ result, months }: { result: Result; months: typeof MONTHS }) {
  const matrix = useMemo(() => correlation(months), [months])
  const tails = useMemo(() => ([0.95, 0.99].map(confidence => ({ confidence, ...tailRisk(result.returns, confidence) }))), [result.returns])
  const stress = useMemo(() => scenarios.map(scenario => ({ ...scenario, impact: periodImpact(months, result.returns, scenario.from, scenario.to) })), [months, result.returns])

  return (
    <div className="qv-analysis">
      <div className="qv-grid-panels">
        <AnalysisPanel icon="matrix" title="자산 상관계수" description="6개 자산의 월간 총수익률 간 피어슨 상관계수입니다.">
          <table className="qv-matrix">
            <caption className="qv-visually-hidden">자산별 월간 수익률 상관계수</caption>
            <thead><tr><td aria-hidden="true" />{ASSETS.map((name, i) => <th scope="col" title={name} key={name}><span aria-hidden="true">{SHORT_NAMES[i] ?? name}</span><span className="qv-visually-hidden">{name}</span></th>)}</tr></thead>
            <tbody>{ASSETS.map((name, row) => (
              <tr key={name}>
                <th scope="row" title={name}><span aria-hidden="true">{SHORT_NAMES[row] ?? name}</span><span className="qv-visually-hidden">{name}</span></th>
                {ASSETS.map((column, col) => {
                  const value = matrix[row]?.[col]
                  return <td key={column} title={`${name} · ${column}: ${coefficientLabel(value)}`} style={{ background: heatBackground(value) }}>{coefficientLabel(value)}</td>
                })}
              </tr>
            ))}</tbody>
          </table>
          <div className="qv-corr-legend" aria-hidden="true"><span>−1.00</span><span className="qv-corr-gradient" /><span>+1.00</span></div>
        </AnalysisPanel>
        <AnalysisPanel icon="shield" title="월간 손실 위험" description="과거 포트폴리오 수익률에서 추정한 손실 크기입니다.">
          <div className="qv-table-scroll" tabIndex={0} role="region" aria-label="월간 손실 위험 표">
            <table className="qv-table">
              <thead><tr><th scope="col">신뢰수준</th><th scope="col"><abbr title="손실 경계값">VaR</abbr></th><th scope="col"><abbr title="꼬리 평균 손실">CVaR</abbr></th></tr></thead>
              <tbody>{tails.map(({ confidence, var: valueAtRisk, cvar }) => <tr key={confidence}><th scope="row">{percent(confidence, false, 0)}</th><td>{percent(valueAtRisk)}</td><td>{percent(cvar)}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="qv-note"><strong>VaR</strong>는 해당 신뢰수준의 손실 경계값이며, <strong>CVaR</strong>는 최악의 월들에서 관측한 평균 손실입니다. 손실 크기는 양수로 표기합니다.</p>
        </AnalysisPanel>
      </div>
      <AnalysisPanel icon="alert" title="위기 구간 스트레스 테스트" description="과거 경로의 각 위기 구간에서 기간 수익률과 중간 최대 낙폭을 비교합니다.">
        <div className="qv-table-scroll" tabIndex={0} role="region" aria-label="위기별 스트레스 테스트 결과 표">
          <table className="qv-table">
            <thead><tr><th scope="col">위기 구간</th><th scope="col">기간 수익률</th><th scope="col">구간 내 MDD</th></tr></thead>
            <tbody>{stress.map(({ label, from, to, impact }) => (
              <tr key={from}>
                <th scope="row">{label}<span className="qv-table-sub">{from.replace('-', '.')}–{to.replace('-', '.')}</span></th>
                <td className={impact ? signClass(impact.total) : undefined}>{impact ? percent(impact.total, true) : '산출 불가'}</td>
                <td className={impact ? signClass(impact.mdd) : undefined}>{impact ? percent(impact.mdd, true) : '산출 불가'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="qv-note">각 구간의 직전 평가액을 출발점으로 사용합니다. 구간 내 최대 낙폭은 회복 이후의 최종 수익률이 보여주지 않는 중간 손실도 반영합니다.</p>
      </AnalysisPanel>
    </div>
  )
}
