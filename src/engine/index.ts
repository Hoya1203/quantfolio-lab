// src/engine/index.ts
// Public contract — educational approximate data, not real investment returns.
export { ASSETS, MONTHS, INITIAL } from './data';
export type { MonthData } from './data';
export type { Cycle, Result } from './backtest';
export { backtest } from './backtest';
export { monteCarlo, correlation, tailRisk } from './risk';
