import { useEffect, useRef } from 'react'
import { Icon } from './Icon'
export function Guide({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return <dialog ref={ref} className="guide-dialog" onCancel={onClose} aria-labelledby="guide-title"
    onClick={e => { if (e.target === ref.current) onClose() }}>
    <div className="guide-inner"><div className="guide-top"><span className="eyebrow">WORKSPACE GUIDE</span>
      <button className="icon-btn" onClick={onClose} aria-label="이용 가이드 닫기"><Icon name="close"/></button></div>
      <h2 id="guide-title">시뮬레이터 이용 가이드</h2>
      <p>자산 배분을 바꾸며 과거의 성과와 미래의 가능성을 비교하는 교육용 도구입니다.</p>
      <h3>01 <span>데이터와 계산 기준</span></h3>
      <p>2006년 1월부터 2025년 12월까지의 240개월 총수익률은 주요 시장 국면을 반영한 고정 근사치입니다.
        실제 지수 시세나 투자 성과가 아닙니다. 초기 원금은 10,000,000원이며, 추가 납입·환율·세금·거래비용은 반영하지 않습니다.</p>
      <h3>02 <span>자산 배분과 리밸런싱</span></h3>
      <p>한 자산의 비중을 바꾸면 다른 비중이 비례 조정됩니다. 60/40은 S&P500 60%와 미국 10년 국채 40%,
        동일비중은 각각 1/6, 올웨더는 주식 30%·미국 국채 55%·금 15%의 근사 배분입니다.
        비중은 소수점 첫째 자리까지 반올림해 표시하며 계산에는 원래 값을 사용합니다.</p>
      <h3>03 <span>수익과 위험 읽기</span></h3>
      <p>CAGR은 연복리수익률, MDD는 고점 대비 최대 하락률입니다. 샤프지수에는 연 3% 무위험수익률을 적용합니다.
        칼마지수는 CAGR을 최대 낙폭의 절댓값으로 나눈 값입니다. 분모가 0이면 산출할 수 없습니다.</p>
      <h3>04 <span>미래 경로 모의실험</span></h3>
      <p>몬테카를로 분석은 같은 달의 6개 자산 수익률을 함께 복원추출해 향후 120개월의 5,000개 경로를 계산합니다.
        모의 분포는 미래 수익을 보장하지 않습니다.</p>
      <h3>05 <span>배당 재투자 비교</span></h3>
      <p>ON은 배당·이자가 재투자된 월별 총수익률을 그대로 적용합니다. OFF는 주식 연 2%, 미국 10년 국채 연 3.5%를
        가정해 월초 보유액에 연율을 12로 나눈 값을 곱하고, 이 금액을 자산 수익에서 분리합니다. 받은 배당·이자는
        평가액에 포함하되 무이자 현금으로 따로 보유하며 리밸런싱에는 사용하지 않습니다. 금과 현금의 배당률은 0%이며,
        현금 자산 자체의 수익률은 그대로 적용합니다. %p(퍼센트포인트)는 ON 수익률에서 OFF 수익률을 뺀 차이입니다.
        예를 들어 10%와 8%의 차이는 2%p입니다.</p>
      <button className="guide-confirm" onClick={onClose}>확인했습니다</button>
    </div></dialog>
}
