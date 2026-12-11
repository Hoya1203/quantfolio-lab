import { useEffect, useMemo, useState } from 'react'
import { ASSETS, MONTHS, backtest } from './engine'
import { PageHead, Topbar } from './components/Header'
import { AllocationDonut, EquityPanel } from './components/Overview'
import { AllocationControls } from './components/AllocationControls'
import { Metrics } from './components/Metrics'
import { DividendComparison } from './components/DividendComparison'
import { Guide } from './components/Guide'
import { Icon } from './components/Icon'
import AnalysisViews from './visuals/AnalysisViews'
import { useSettings, CYCLES, type View } from './lib/workspace'
import { downloadCsv } from './lib/export'
import './styles/shell.css'
import './styles/dashboard.css'
import './styles/controls.css'
import './styles/responsive.css'
export default function App() {
  const { settings, update, message, clearMessage } = useSettings()
  const { weights, cycle, theme, years, reinvest } = settings
  const [view, setView] = useState<View>('dashboard')
  const [guide, setGuide] = useState(false)
  const [toast, setToast] = useState('')
  const months = useMemo(() => MONTHS.slice(-(years * 12)), [years])
  const scenarios = useMemo(() => ({
    on: backtest(weights, cycle, months, true),
    off: backtest(weights, cycle, months, false),
  }), [weights, cycle, months])
  const result = reinvest ? scenarios.on : scenarios.off
  const assets = useMemo(() => ASSETS.map((_, i) => backtest(ASSETS.map((_, j) => i === j ? 100 : 0),
    'none', months, reinvest).values), [months, reinvest])
  useEffect(() => { document.title = 'Quantfolio LAB · 퀀트 포트폴리오 시뮬레이터' }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])
  const go = (v: View) => { setView(v); window.scrollTo({ top: 0 }) }
  const exportData = () => {
    downloadCsv(months, result, assets[1], settings)
    setToast(`${months.length}개월의 분석 결과를 CSV로 내보냈습니다.`)
  }
  return <>
    <Topbar view={view} onView={go} light={theme === 'light'}
      onTheme={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })} onGuide={() => setGuide(true)}/>
    <main className="workspace">
      <PageHead view={view} start={months[0].date} end={months[months.length - 1].date}
        count={months.length} onExport={exportData} onGuide={() => setGuide(true)}/>
      {view === 'dashboard' ? <>
        <div className="overview-grid">
          <EquityPanel months={months} result={result} assets={assets} years={years} onYears={n => update({ years: n })}/>
          <AllocationDonut weights={weights}/>
        </div>
        <DividendComparison on={scenarios.on} off={scenarios.off} reinvest={reinvest}
          onToggle={() => update({ reinvest: !reinvest })}/>
        <div className="section-caption"><h2>핵심 성과 지표</h2><span>PERFORMANCE METRICS</span>
          <div className="caption-rule"/><small>{years}년 기준 · 배당 재투자 {reinvest ? 'ON' : 'OFF'}</small></div>
        <Metrics result={result}/>
      </> : <>
        <div className="analysis-context"><span><i className="live-dot"/>현재 포트폴리오</span>
          <span>{months.length}개월 · {CYCLES[cycle]} 리밸런싱 · 배당 재투자 {reinvest ? 'ON' : 'OFF'}</span>
          <button onClick={() => go('dashboard')}>대시보드로 <Icon name="arrow" size={13}/></button></div>
        <AnalysisViews view={view} weights={weights} cycle={cycle} result={result} months={months} reinvest={reinvest}
          onCycle={c => update({ cycle: c })}/>
      </>}
      <AllocationControls weights={weights} cycle={cycle} onWeights={w => update({ weights: w })}
        onCycle={c => update({ cycle: c })}/>
      <footer className="page-footer"><span><span className="footer-mark">▥</span> Quantfolio <b>LAB</b></span>
        <span>월별 총수익률 기준 <i>·</i> 환율·세금·거래비용 미반영</span>
        <button onClick={() => setGuide(true)}><Icon name="info" size={12}/>데이터 및 계산 기준</button></footer>
    </main>
    {guide && <Guide onClose={() => setGuide(false)}/>}
    {(toast || message) && <div className="toast" role="status"><Icon name={message ? 'info' : 'check'} size={16}/>
      {message || toast}<button onClick={() => { setToast(''); clearMessage() }} aria-label="알림 닫기"><Icon name="close" size={14}/></button></div>}
  </>
}
