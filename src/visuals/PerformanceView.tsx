import { useMemo } from 'react'
import { backtest } from '../engine'
import type { Cycle, MONTHS, Result } from '../engine'
import AnalysisPanel from './AnalysisPanel'
import EquityChart from './EquityChart'
import { percent, signClass, won } from './chartUtils'
export const CYCLES: { value: Cycle; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'monthly', label: '매월' },
  { value: 'quarterly', label: '분기' },
  { value: 'yearly', label: '매년' },
]
export default function PerformanceView({ weights, cycle, reinvest, result, months, onCycle }: { weights: number[]; cycle: Cycle; reinvest: boolean; result: Result; months: typeof MONTHS; onCycle: (cycle: Cycle) => void }) {
  const strategies = useMemo(() => CYCLES.map(({ value, label }) => ({ value, label, measures: value === cycle ? result : backtest(weights, value, months, reinvest) })), [weights, cycle, reinvest, result, months])
  const chartProps = { months, values: result.values, assetValues: [], visible: [], drawdowns: result.drawdowns, annual: result.annual }
  return (
    <div className="qv-analysis">
      <div className="qv-grid-panels">
        <AnalysisPanel icon="bars" title="연도별 수익률" description="각 연도의 월간 수익률을 복리로 계산했습니다.">
          <EquityChart {...chartProps} mode="annual" />
        </AnalysisPanel>
        <AnalysisPanel icon="drawdown" title="낙폭 추이" description="지금까지의 최고 평가액에서 얼마나 하락했는지 보여줍니다.">
          <EquityChart {...chartProps} mode="drawdown" />
        </AnalysisPanel>
      </div>
      <AnalysisPanel icon="cycle" title="리밸런싱 전략 비교" description="같은 초기 비중을 네 가지 주기로 운용한 결과를 비교합니다." controls={
        <label className="qv-control">
          적용 주기
          <select value={cycle} onChange={event => onCycle(event.target.value as Cycle)}>
            {CYCLES.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
      }>
        <div className="qv-table-scroll" tabIndex={0} role="region" aria-label="리밸런싱 성과 비교표">
          <table className="qv-table">
            <thead><tr><th scope="col">주기</th><th scope="col">최종 자산</th><th scope="col"><abbr title="연복리수익률">CAGR</abbr></th><th scope="col">연 변동성</th><th scope="col"><abbr title="최대 낙폭">MDD</abbr></th></tr></thead>
            <tbody>{strategies.map(({ value, label, measures }) => {
              const selected = value === cycle
              const end = measures.values[measures.values.length - 1]
              const drawdown = -Math.abs(measures.mdd)
              return (
                <tr key={value} className={selected ? 'qv-selected-row' : undefined}>
                  <th scope="row">{label}{selected && <span className="qv-selected-label">적용 중</span>}</th>
                  <td>{Number.isFinite(end) ? won(end) : '산출 불가'}</td>
                  <td className={signClass(measures.cagr)}>{percent(measures.cagr, true)}</td>
                  <td>{percent(measures.vol)}</td>
                  <td className={signClass(drawdown)}>{percent(drawdown, true)}</td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
        <p className="qv-note">리밸런싱 사이에는 자산별 수익률에 따라 비중이 변하며, 정해진 주기에만 목표 비중으로 되돌립니다.</p>
      </AnalysisPanel>
    </div>
  )
}
