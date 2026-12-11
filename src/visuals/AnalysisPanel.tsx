import { useId } from 'react'
import type { ReactNode } from 'react'

export type PanelIcon = 'bars' | 'drawdown' | 'cycle' | 'matrix' | 'shield' | 'alert' | 'fan' | 'target' | 'finish'

const paths: Record<PanelIcon, string> = {
  bars: 'M4 19.5h16M7 16v-3m5 3V8m5 8V5',
  drawdown: 'M4 5v14h16M7 8l4 4 3-1 5 5m-4 0h4v-4',
  cycle: 'M20 11a8 8 0 0 0-14-4l-2 2m0-5v5h5m-5 4a8 8 0 0 0 14 4l2-2m0 5v-5h-5',
  matrix: 'M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16',
  shield: 'M12 3l7 3v5c0 4.6-3 7.7-7 10-4-2.3-7-5.4-7-10V6l7-3zm0 5v5.5m0 3.25h.01',
  alert: 'M10.3 4.6a1.9 1.9 0 0 1 3.4 0l6.9 12.1a1.9 1.9 0 0 1-1.6 2.8H5a1.9 1.9 0 0 1-1.6-2.8l6.9-12.1zM12 9v3.8m0 3.3h.01',
  fan: 'M4 5v14h16M7 15l4-3 8-6M7 15l4-1 8-3M7 15l4 1 8 1',
  target: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0m8 0m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0m4 0h.01',
  finish: 'M5 21V4m0 1c3-2 5 .8 8 1 2.2.1 3.7-1.1 5-2v10c-1.3.9-2.8 2.1-5 2-3-.2-5-3-8-1',
}

export default function AnalysisPanel({ icon, title, description, controls, children }: { icon: PanelIcon; title: string; description?: string; controls?: ReactNode; children: ReactNode }) {
  const id = useId()
  return (
    <section className="qv-panel" aria-labelledby={id}>
      <header className="qv-panel-head">
        <div className="qv-panel-title-group">
          <span className="qv-panel-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={paths[icon]} /></svg>
          </span>
          <div>
            <h2 className="qv-panel-title" id={id}>{title}</h2>
            {description && <p className="qv-panel-desc">{description}</p>}
          </div>
        </div>
        {controls}
      </header>
      {children}
    </section>
  )
}
