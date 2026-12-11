import { ASSETS, type MONTHS, type Result } from '../engine'
import { CYCLES, type Settings } from './workspace'
export function downloadCsv(months: typeof MONTHS, result: Result, benchmark: number[], settings: Settings) {
  const rows: (string | number)[][] = [
    ['퀀트 포트폴리오 백테스트', '교육용 근사 데이터 — 실제 투자 성과가 아닙니다'],
    ['기준', '초기 원금 10000000원', '환율·세금·거래비용 미반영', '무위험수익률 연 3%'],
    ['리밸런싱', CYCLES[settings.cycle]],
    ['배당 재투자', settings.reinvest ? 'ON' : 'OFF'],
    ['배당 계산 기준', '기초 데이터: 자산별 월 총수익률',
      'ON: 총수익률 적용 · OFF: 주식 연 2%, 미국 10년 국채 연 3.5%, 금·현금 0% 가정',
      'OFF: 월초 보유액에 연율/12를 적용한 배당·이자는 평가액에 포함하되 무이자 현금으로 별도 보유하며 리밸런싱에서 제외'],
    ['목표 자산', ...ASSETS], ['목표 비중(%)', ...settings.weights.map(w => +w.toFixed(6))],
    ['월', ...ASSETS.map(n => `${n} 기초 월 총수익률(%)`), '포트폴리오 수익률(%)', '평가액(원)', '낙폭(%)', 'S&P500 평가액(원)'],
    ...months.map((m, i) => [m.date, ...m.returns.map(v => (v * 100).toFixed(6)),
      (result.returns[i] * 100).toFixed(6), Math.round(result.values[i + 1]),
      (result.drawdowns[i + 1] * 100).toFixed(6), Math.round(benchmark[i + 1])]),
  ]
  const csv = '\uFEFF' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `Quantfolio_교육용_백테스트_${months[0].date}_${months[months.length - 1].date}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
