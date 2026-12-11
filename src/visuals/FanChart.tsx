import { useId } from 'react'
import { PORTFOLIO_COLOR, axisTicks, bandPath, linePath, manwon, useChartSize } from './chartUtils'
import './visuals.css'
export default function FanChart({ bands, initial }: { bands: number[][]; initial: number }) {
  const { ref, width, height: compactHeight } = useChartSize()
  const titleId = useId()
  const descriptionId = useId()
  const small = width < 470
  const height = small ? compactHeight + 12 : 280
  const data = bands.length === 120 ? [[initial, initial, initial, initial, initial], ...bands] : bands
  const p5 = data.map(row => row[0])
  const p25 = data.map(row => row[1])
  const median = data.map(row => row[2])
  const p75 = data.map(row => row[3])
  const p95 = data.map(row => row[4])
  const left = small ? 49 : 58
  const right = width - 13
  const top = 23
  const bottom = height - 25
  const plotWidth = right - left
  const final = Math.max(0, data.length - 1)
  const ticks = axisTicks(0, Math.max(initial, ...p95), small ? 4 : 5)
  const max = ticks[ticks.length - 1]
  const x = (i: number) => left + i * plotWidth / Math.max(1, final)
  const y = (value: number) => bottom - (bottom - top) * value / max
  const monthMarks = small ? [0, 24, 60, 96, 120] : [0, 12, 24, 36, 48, 60, 72, 84, 96, 108, 120]
  return (
    <div className="qv-chart" ref={ref}>
      <svg className="qv-chart-svg" viewBox={`0 0 ${width} ${height}`} height={height} role="img" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <title id={titleId}>10년 몬테카를로 평가액 분포</title>
        <desc id={descriptionId}>{data.length > 0 ? `금액 단위는 만원입니다. 중앙값과 25–75%, 5–95% 분위수 구간을 표시합니다. 만기 중앙값은 ${manwon(median[final])}만원입니다.` : '표시할 경로가 없습니다.'}</desc>
        {data.length ? <>
          <text className="qv-axis-unit" x="2" y="10">(만원)</text>
          {ticks.map(value => <g key={value}>
            <line className={`qv-grid${value === 0 ? ' qv-grid-zero' : ''}`} x1={left} x2={right} y1={y(value)} y2={y(value)} />
            <text className="qv-axis" textAnchor="end" dominantBaseline="middle" x={left - 8} y={y(value)}>{manwon(value)}</text>
          </g>)}
          {monthMarks.filter(month => month <= final).map(month => <g key={month}>
            <line className="qv-grid qv-grid-vertical" x1={x(month)} x2={x(month)} y1={top} y2={bottom} />
            <text className="qv-axis" x={x(month)} y={bottom + 18} textAnchor={month === 0 ? 'start' : month === final ? 'end' : 'middle'}>{month === 0 ? '시작' : `${month / 12}년`}</text>
          </g>)}
          <path d={bandPath(p5, p95, x, y)} className="qv-fan-outer" />
          <path d={bandPath(p25, p75, x, y)} className="qv-fan-inner" />
          <line className="qv-fan-baseline" x1={left} x2={right} y1={y(initial)} y2={y(initial)} />
          <path className="qv-line qv-line-main" d={linePath(median, x, y)} stroke={PORTFOLIO_COLOR} />
          <circle className="qv-end-dot" cx={x(final)} cy={y(median[final])} r="3.2" fill={PORTFOLIO_COLOR} />
        </> : <text className="qv-chart-empty" x={width / 2} y={height / 2} textAnchor="middle">표시할 모의 경로가 없습니다.</text>}
      </svg>
    </div>
  )
}
