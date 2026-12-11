import { useId, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { ASSET_COLORS, PORTFOLIO_COLOR, axisTicks, bandPath, linePath, manwon, percent, useChartSize } from './chartUtils'
import './visuals.css'
export interface EquityChartProps {
  months: { date: string; returns: number[] }[]
  values: number[]
  assetValues: number[][]
  visible: boolean[]
  drawdowns: number[]
  annual: { year: number; value: number }[]
  mode: 'equity' | 'drawdown' | 'annual'
}
const assetNames = ['KOSPI200', 'S&P500', 'NASDAQ100', '미국 10년 국채', '금', '현금']
const modeNames = { equity: '누적 자산 추이', drawdown: '최고점 대비 낙폭 추이', annual: '연도별 수익률' }
const edgeAnchor = (index: number, last: number) => index === 0 ? 'start' : index === last ? 'end' : 'middle'
function timeTicks(months: EquityChartProps['months'], initial: boolean, compact: boolean) {
  if (!months.length) return []
  const firstYear = Number(months[0].date.slice(0, 4))
  const lastYear = Number(months[months.length - 1].date.slice(0, 4))
  if (firstYear === lastYear) return [{ index: 0, label: String(firstYear) }]
  const step = compact ? 5 : Math.max(2, Math.ceil((lastYear - firstYear) / 5))
  const ticks = [{ index: 0, label: String(firstYear) }]
  for (let year = firstYear + step; year < lastYear; year += step) {
    if (lastYear - year < step / 2) break
    const index = months.findIndex(month => month.date.startsWith(String(year)))
    if (index >= 0) ticks.push({ index: index + Number(initial), label: String(year) })
  }
  return [...ticks, { index: months.length - 1 + Number(initial), label: String(lastYear) }]
}
export function EquityChart({ months, values, assetValues, visible, drawdowns, annual, mode }: EquityChartProps) {
  const { ref, width, height } = useChartSize()
  const gradientId = useId()
  const titleId = useId()
  const descriptionId = useId()
  const [cursor, setCursor] = useState<{ index: number; mode: EquityChartProps['mode']; source: 'keyboard' | 'pointer' } | null>(null)
  const small = width < 470
  const left = mode === 'equity' ? (small ? 48 : 59) : (small ? 43 : 53)
  const right = width - 12
  const top = 22
  const bottom = height - 27
  const plotWidth = Math.max(1, right - left)
  const plotHeight = bottom - top
  const isAnnual = mode === 'annual'
  const isEquity = mode === 'equity'
  const isDrawdown = mode === 'drawdown'
  const downColor = 'var(--qv-down)'
  const mainColor = isDrawdown ? downColor : PORTFOLIO_COLOR
  const portfolio = isEquity ? values : isAnnual ? annual.map(({ value }) => value) : drawdowns.map(value => -Math.abs(value))
  const series = isEquity ? assetValues.flatMap((data, i) => visible[i] && data.length ? [{ data, label: assetNames[i], color: ASSET_COLORS[i] }] : []) : []
  const n = portfolio.length
  const includesInitial = n === months.length + 1
  const min = isEquity ? 0 : Math.min(0, ...portfolio, !isAnnual ? -0.01 : 0)
  const max = isEquity ? Math.max(1, ...portfolio, ...series.flatMap(({ data }) => data)) : isAnnual ? Math.max(0.01, ...portfolio) : 0
  const ticks = axisTicks(min, max, small ? 4 : 5)
  const yMin = ticks[0]
  const yMax = ticks[ticks.length - 1]
  const x = (i: number) => left + (isAnnual ? (i + 0.5) / Math.max(1, n) : i / Math.max(1, n - 1)) * plotWidth
  const y = (v: number) => bottom - ((v - yMin) / (yMax - yMin || 1)) * plotHeight
  const xTicks = isAnnual
    ? annual.flatMap(({ year }, i) => i === 0 || i === n - 1 || (i % (small ? 5 : 3) === 0 && i < n - 2) ? [{ index: i, label: String(year) }] : [])
    : timeTicks(months, includesInitial, small)
  const active = cursor?.mode === mode && n ? Math.min(cursor.index, n - 1) : null
  const activeX = active === null ? 0 : x(active)
  const barWidth = Math.max(1, Math.min(26, (plotWidth / Math.max(1, n)) * 0.66))
  const axisValue = (value: number) => isEquity ? manwon(value) : percent(value, isAnnual, Math.abs(value) > 0 && Math.abs(value * 100 - Math.round(value * 100)) > 1e-7 ? 1 : 0)
  const tooltipDate = active === null ? '' : isAnnual ? `${annual[active].year}년` : includesInitial && active === 0 ? '시작 원금' : (months[active - Number(includesInitial)]?.date ?? '').replace('-', '.')
  const formatValue = (value: number) => isEquity ? `${manwon(value)}만원` : percent(value, true)
  const tooltipRows = active === null ? [] : [
    { label: isEquity ? '포트폴리오' : isAnnual ? '연간 수익률' : '낙폭', value: portfolio[active], color: isAnnual ? (portfolio[active] < 0 ? downColor : 'var(--qv-up)') : mainColor },
    ...series.flatMap(({ label, data, color }) => data[active] === undefined ? [] : [{ label, value: data[active], color }]),
  ]
  const tooltipWidth = Math.min(184, width - 10)
  const tooltipHeight = 33 + tooltipRows.length * 18
  const tooltipX = activeX + tooltipWidth + 13 < width - 4 ? activeX + 11 : Math.max(5, activeX - tooltipWidth - 11)
  const tooltipY = top + 4
  function point(event: PointerEvent<SVGSVGElement>) {
    if (!n) return
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const px = (event.clientX - bounds.left) * width / bounds.width
    const py = (event.clientY - bounds.top) * height / bounds.height
    if (px < left - 4 || px > right + 4 || py < top || py > bottom) {
      if (cursor?.source === 'pointer') setCursor(null)
      return
    }
    const progress = (px - left) / plotWidth
    const index = Math.min(n - 1, Math.max(0, isAnnual ? Math.floor(progress * n) : Math.round(progress * (n - 1))))
    if (active !== index || cursor?.source !== 'pointer') setCursor({ index, mode, source: 'pointer' })
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      setCursor(null)
      return
    }
    if (!n || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const origin = active ?? (event.key === 'ArrowLeft' ? n : -1)
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? n - 1 : origin + (event.key === 'ArrowLeft' ? -1 : 1)
    setCursor({ index: Math.max(0, Math.min(n - 1, index)), mode, source: 'keyboard' })
  }
  return (
    <div className="qv-chart" ref={ref} role="group" aria-label={`${modeNames[mode]} 차트`} aria-describedby={descriptionId} tabIndex={n ? 0 : undefined} onKeyDown={keyboard} onBlur={() => setCursor(null)}>
      <svg className="qv-chart-svg" viewBox={`0 0 ${width} ${height}`} height={height} role="img" aria-labelledby={titleId} aria-describedby={descriptionId} onPointerMove={point} onPointerDown={point} onPointerLeave={() => { if (cursor?.source === 'pointer') setCursor(null) }}>
        <title id={titleId}>{modeNames[mode]}</title>
        <desc id={descriptionId}>{n ? `${isEquity ? '단위는 만원입니다.' : '단위는 퍼센트입니다.'} 좌우 방향키로 시점별 수치를 확인할 수 있습니다.` : '표시할 데이터가 없습니다.'}</desc>
        {n ? <>
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={mainColor} stopOpacity=".22" />
              <stop offset="100%" stopColor={mainColor} stopOpacity=".012" />
            </linearGradient>
          </defs>
          <text className="qv-axis-unit" x="2" y="10">{isEquity ? '(만원)' : '(%)'}</text>
          {xTicks.map(({ index, label }) => (
            <g key={label}>
              {!isAnnual && <line className="qv-grid qv-grid-vertical" x1={x(index)} x2={x(index)} y1={top} y2={bottom} />}
              <text className="qv-axis" textAnchor={isAnnual ? 'middle' : edgeAnchor(index, n - 1)} x={x(index)} y={bottom + 19}>{label}</text>
            </g>
          ))}
          {ticks.map(value => (
            <g key={value}>
              <line className={`qv-grid${value === 0 ? ' qv-grid-zero' : ''}`} x1={left} x2={right} y1={y(value)} y2={y(value)} />
              <text className="qv-axis" textAnchor="end" dominantBaseline="middle" x={left - 8} y={y(value)}>{axisValue(value)}</text>
            </g>
          ))}
          {!isAnnual && <path d={bandPath(Array(n).fill(0), portfolio, x, y)} fill={`url(#${gradientId})`} />}
          {series.map(({ label, color, data }) => <path className="qv-line qv-line-asset" key={label} d={linePath(data, x, y)} stroke={color} />)}
          {isAnnual ? portfolio.map((value, i) => (
            <rect className={value > 0 ? 'qv-bar-positive' : value < 0 ? 'qv-bar-negative' : 'qv-bar-zero'} key={annual[i].year} x={x(i) - barWidth / 2} y={Math.min(y(value), y(0))} width={barWidth} height={Math.max(1, Math.abs(y(0) - y(value)))} rx="2" opacity={active !== null && active !== i ? 0.65 : 1} />
          )) : <path className="qv-line qv-line-main" d={linePath(portfolio, x, y)} stroke={mainColor} />}
          {series.map(({ label, color, data }) => <circle className="qv-end-dot" key={label} cx={x(data.length - 1)} cy={y(data[data.length - 1])} r="2.6" fill={color} />)}
          {!isAnnual && <circle className="qv-end-dot" cx={x(n - 1)} cy={y(portfolio[n - 1])} r="3.2" fill={mainColor} />}
          {active !== null && <g className="qv-tooltip-group" aria-hidden="true">
            <line className="qv-crosshair" x1={activeX} x2={activeX} y1={top} y2={bottom} />
            {[...tooltipRows].reverse().map(({ label, value, color }) => <circle className="qv-end-dot" key={label} cx={activeX} cy={y(value)} r="3.4" fill={color} />)}
            <g transform={`translate(${tooltipX},${tooltipY})`}>
              <rect className="qv-tooltip-bg" width={tooltipWidth} height={tooltipHeight} rx="7" />
              <text className="qv-tooltip-date" x="10" y="17">{tooltipDate}</text>
              {tooltipRows.map(({ label, color, value }, index) => (
                <g key={label} transform={`translate(0, ${31 + index * 18})`}>
                  <circle fill={color} cx="11" cy="-3" r="2.8" />
                  <text className="qv-tooltip-label" x="19">{label}</text>
                  <text className="qv-tooltip-value" style={isDrawdown ? { fill: downColor } : undefined} textAnchor="end" x={tooltipWidth - 10}>{formatValue(value)}</text>
                </g>
              ))}
            </g>
          </g>}
        </> : <text className="qv-chart-empty" x={width / 2} y={height / 2} textAnchor="middle">표시할 데이터가 없습니다.</text>}
      </svg>
      <span className="qv-visually-hidden" aria-live="polite">{cursor?.source === 'keyboard' && active !== null ? `${tooltipDate}, ${tooltipRows.map(({ label, value }) => `${label} ${formatValue(value)}`).join(', ')}` : ''}</span>
    </div>
  )
}
export default EquityChart
