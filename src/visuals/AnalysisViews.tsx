import type { Cycle, MONTHS, Result } from '../engine'
import MonteView from './MonteView'
import PerformanceView from './PerformanceView'
import RiskView from './RiskView'
import './visuals.css'
export interface AnalysisViewsProps {
  view: 'performance' | 'risk' | 'monte'
  weights: number[]
  cycle: Cycle
  reinvest: boolean
  result: Result
  months: typeof MONTHS
  onCycle: (cycle: Cycle) => void
}
export default function AnalysisViews({ view, weights, cycle, reinvest, result, months, onCycle }: AnalysisViewsProps) {
  switch (view) {
    case 'performance':
      return <PerformanceView weights={weights} cycle={cycle} reinvest={reinvest} result={result} months={months} onCycle={onCycle} />
    case 'risk':
      return <RiskView result={result} months={months} />
    case 'monte':
      return <MonteView weights={weights} cycle={cycle} months={months} reinvest={reinvest} />
  }
}
