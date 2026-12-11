import { useMemo } from 'react'
import { INITIAL, monteCarlo } from '../engine'
import type { Cycle, MONTHS } from '../engine'
import AnalysisPanel from './AnalysisPanel'
import FanChart from './FanChart'
import { percent, won } from './chartUtils'
export default function MonteView({ weights, cycle, months, reinvest }: { weights: number[]; cycle: Cycle; months: typeof MONTHS; reinvest: boolean }) {
  const { bands, lossProbability } = useMemo(() => monteCarlo(weights, cycle, months, reinvest), [weights, cycle, months, reinvest])
  const final = bands[bands.length - 1]
  return (
    <div className="qv-analysis">
      <div className="qv-monte-layout">
        <AnalysisPanel icon="fan" title="10년 몬테카를로 팬차트" description="120개월 · 모의 경로 5,000개 · 각 시점의 평가액 분포">
          <FanChart bands={bands} initial={INITIAL} />
          <div className="qv-fan-legend" role="group" aria-label="팬차트 범례">
            <span><i className="qv-fan-key qv-fan-key-median" aria-hidden="true" /> 중앙값</span>
            <span><i className="qv-fan-key qv-fan-key-inner" aria-hidden="true" /> 25–75 분위수</span>
            <span><i className="qv-fan-key qv-fan-key-outer" aria-hidden="true" /> 5–95 분위수</span>
            <span><i className="qv-fan-key qv-fan-key-baseline" aria-hidden="true" /> 초기 원금</span>
          </div>
        </AnalysisPanel>
        <div className="qv-monte-summary">
          <AnalysisPanel icon="target" title="원금 손실 확률" description="10년 만기 기준">
            <div className="qv-probability">{percent(lossProbability)}</div>
            <p className="qv-note">만기 평가액이 초기 원금 {won(INITIAL)}보다 작은 경로의 비율입니다.</p>
          </AnalysisPanel>
          <AnalysisPanel icon="finish" title="만기 평가액" description="10년 후 모의 평가액 분포">
            {final ? <dl className="qv-stat-list">
              <div><dt>5분위수</dt><dd>{won(final[0])}</dd></div>
              <div><dt>중앙값</dt><dd>{won(final[2])}</dd></div>
              <div><dt>95분위수</dt><dd>{won(final[4])}</dd></div>
            </dl> : <p className="qv-note">표시할 모의 경로가 없습니다.</p>}
          </AnalysisPanel>
        </div>
      </div>
      <AnalysisPanel icon="shield" title="모의실험 가정" description="과거 백테스트와 별개인 교육용 시뮬레이션이며, 미래 수익을 예측하지 않습니다.">
        <p className="qv-note">같은 달의 여섯 자산 총수익률을 한 묶음으로 복원추출해 자산 간 동시 움직임을 유지하고, 선택한 배당 재투자 모드를 각 경로에 적용합니다. 고정된 난수 시드를 사용하므로 같은 조건으로 다시 계산하면 결과가 같습니다. 모의실험에는 월수익률의 시간 순서와 환율·세금·거래비용을 반영하지 않습니다.</p>
      </AnalysisPanel>
    </div>
  )
}
