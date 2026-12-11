import type { CSSProperties } from 'react'

const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  trend: 'M3 17l6-6 4 3 8-9 M15 5h6v6',
  chart: 'M3 4v16h18 M6 15l4-5 4 2 6-8',
  shield: 'M12 3l8 3v5c0 5-3.6 8.2-8 10-4.4-1.8-8-5-8-10V6z M8.5 12l2.5 2.5 4.5-5',
  layers: 'M12 3L2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M19 5l-1.5 1.5 M6.5 17.5L5 19',
  moon: 'M20.5 14A8.5 8.5 0 0 1 10 3.5 8.7 8.7 0 1 0 20.5 14z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M9 9a3 3 0 1 1 4.2 2.8C12 12.4 12 13 12 14 M12 17h.01',
  calendar: 'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 11v6 M12 7h.01',
  arrow: 'M5 12h14 M14 7l5 5-5 5',
  arrowUp: 'M6 18L18 6 M6 6h12v12',
  sliders: 'M3 6h7 M14 6h7 M3 12h12 M19 12h2 M3 18h2 M9 18h12 M10 3v6 M15 9v6 M5 15v6',
  pie: 'M11 3a9 9 0 1 0 10 10H11z M14 2v8h8a9 9 0 0 0-8-8z',
  chevron: 'M7 10l5 5 5-5',
  refresh: 'M20 8a8.2 8.2 0 1 0 0 8 M20 3v5h-5',
  bars: 'M4 20v-7h3v7z M10.5 20V4h3v16z M17 20V8h3v12z',
  plus: 'M12 5v14 M5 12h14',
  check: 'M4 12l5 5L20 6',
  close: 'M6 6l12 12 M18 6L6 18',
  flow: 'M2 13h5l3-8 4 14 3-8h5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 7v5l3 2',
  split: 'M3 18h4l9-12h5 M16 18h5L7 6H3 M18 3l3 3-3 3 M18 15l3 3-3 3',
  book: 'M3 4h6q3 0 3 3 0-3 3-3h6v15h-6q-3 0-3 2 0-2-3-2H3z M12 7v14',
}
export type IconName = keyof typeof paths
export function Icon({ name, size = 16, style }: { name: IconName; size?: number; style?: CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
    <path d={paths[name]} />
  </svg>
}
export function Brand() {
  return <span className="brand"><svg width="30" height="32" viewBox="0 0 32 32" aria-hidden="true">
    <g fill="var(--color-primary)"><path d="M2 20l7-4v12l-7 3z"/><path d="M12 12l7-4v20l-7 3z"/>
    <path d="M22 4l7-4v28l-7 3z"/></g>
  </svg><span>Quantfolio</span><small>LAB</small></span>
}
