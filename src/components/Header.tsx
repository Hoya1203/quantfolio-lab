import { Icon, Brand, type IconName } from './Icon'
import type { View } from '../lib/workspace'

const pages: { id: View; label: string; icon: IconName }[] = [
  { id: 'dashboard', label: '대시보드', icon: 'grid' },
  { id: 'performance', label: '성과 분석', icon: 'chart' },
  { id: 'risk', label: '리스크 분석', icon: 'shield' },
  { id: 'monte', label: '몬테카를로', icon: 'layers' },
]
export function Topbar({ view, onView, light, onTheme, onGuide }: {
  view: View; onView: (v: View) => void; light: boolean; onTheme: () => void; onGuide: () => void
}) {
  return <header className="topbar"><div className="topbar-inner">
    <button className="brand-btn" onClick={() => onView('dashboard')} aria-label="Quantfolio 대시보드"><Brand /></button>
    <nav className="main-nav" aria-label="분석 메뉴">{pages.map(p =>
      <button key={p.id} className={p.id === view ? 'active' : ''} aria-current={p.id === view ? 'page' : undefined}
        onClick={() => onView(p.id)}><Icon name={p.icon} size={16} />{p.label}</button>,
    )}</nav>
    <div className="top-tools">
      <button className="icon-btn" onClick={onTheme} aria-label={light ? '다크 테마로 전환' : '라이트 테마로 전환'}
        title={light ? '다크 테마로 전환' : '라이트 테마로 전환'}><Icon name={light ? 'moon' : 'sun'} size={18} /></button>
      <span className="tools-divider" />
      <button className="guide-btn" onClick={onGuide}><Icon name="book" size={15} /><span>이용 가이드</span></button>
    </div>
  </div></header>
}
const heads: Record<View, [string, string, string]> = {
  dashboard: ['PORTFOLIO WORKSPACE', '포트폴리오 시뮬레이터', '자산 배분에 따른 장기 성과와 리스크를 한눈에 비교하세요.'],
  performance: ['PERFORMANCE ANALYSIS', '포트폴리오 성과 분석', '연도별 수익률과 낙폭으로 리밸런싱 전략의 차이를 비교하세요.'],
  risk: ['RISK INTELLIGENCE', '포트폴리오 리스크 분석', '자산 간 상관관계와 시장 위기에서의 손실 위험을 살펴보세요.'],
  monte: ['MONTE CARLO SIMULATION', '몬테카를로 시뮬레이션', '과거 월별 수익률을 토대로 향후 10년의 자산 분포를 탐색하세요.'],
}
export function PageHead({ view, start, end, count, onExport, onGuide }: {
  view: View; start: string; end: string; count: number; onExport: () => void; onGuide: () => void
}) {
  const [eyebrow, title, sub] = heads[view]
  return <>
    <div className="page-head">
      <div><div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div><h1>{title}</h1><p>{sub}</p></div>
      <div className="head-actions"><span className="date-range"><Icon name="calendar" size={15}/>
        {start.replace('-', '.')} <span className="date-dash">—</span> {end.replace('-', '.')}</span>
        <button className="export-btn" onClick={onExport}><Icon name="download" size={15}/>CSV 내보내기</button></div>
    </div>
    <div className="data-notice"><div><Icon name="info" size={15}/><b>교육용 근사 데이터</b>
      <span className="notice-separator">|</span><span>실제 투자 성과가 아닙니다.</span>
      <button onClick={onGuide} aria-label="교육용 데이터 기준 보기"><Icon name="arrowUp" size={12}/></button></div>
      <span className="data-count"><i />월별 데이터 {count}개</span></div>
  </>
}
