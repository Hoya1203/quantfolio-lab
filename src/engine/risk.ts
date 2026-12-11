import { MonthData, MONTHS as DEFAULT_MONTHS, INITIAL } from './data';
import { backtest, Cycle } from './backtest';
// ── Seeded PRNG (Mulberry32) for reproducible Monte Carlo ──────────────────
function mulberry32(seed: number) {
  let s = seed;
  return function () {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/**
 * Monte Carlo: 5000 paths × 120 months.
 * Resamples whole monthly return vectors (bootstrap) to preserve cross-asset correlation.
 * bands[time=0..120][5 quantiles: .05,.25,.50,.75,.95] in won values.
 * lossProbability: fraction of paths ending below INITIAL.
 * reinvest: passed through to backtest for each path.
 */
export function monteCarlo(
  weights: number[],
  cycle: Cycle,
  months: MonthData[] = DEFAULT_MONTHS,
  reinvest = true
): { bands: number[][]; lossProbability: number } {
  const PATHS = 5000;
  const HORIZON = 120;
  const rand = mulberry32(20250101);
  const n = months.length;
  // Store terminal values and per-time-step distributions
  const terminalValues: number[] = [];
  // Accumulate per-time-step arrays lazily
  const stepVals: number[][] = Array.from({ length: HORIZON + 1 }, () => []);
  for (let p = 0; p < PATHS; p++) {
    // Build a synthetic 120-month sequence by resampling from historical months
    const syntheticMonths: MonthData[] = [];
    for (let t = 0; t < HORIZON; t++) {
      const idx = Math.floor(rand() * n);
      syntheticMonths.push(months[idx]);
    }
    const result = backtest(weights, cycle, syntheticMonths, reinvest);
    for (let t = 0; t <= HORIZON; t++) {
      stepVals[t].push(result.values[t]);
    }
    terminalValues.push(result.values[HORIZON]);
  }
  // Compute quantile bands at each time step 0..120
  const quantiles = [0.05, 0.25, 0.5, 0.75, 0.95];
  const bands: number[][] = [];
  for (let t = 0; t <= HORIZON; t++) {
    const vals = stepVals[t].slice().sort((a, b) => a - b);
    const row: number[] = quantiles.map(q => {
      const pos = q * (PATHS - 1);
      const lo = Math.floor(pos);
      const hi = Math.ceil(pos);
      return vals[lo] + (vals[hi] - vals[lo]) * (pos - lo);
    });
    bands.push(row);
  }
  const lossProbability = terminalValues.filter(v => v < INITIAL).length / PATHS;
  return { bands, lossProbability };
}
/**
 * Pearson correlation matrix for the 6 assets from monthly returns.
 * Returns 6×6 matrix.
 */
export function correlation(months: MonthData[] = DEFAULT_MONTHS): number[][] {
  const nAssets = 6;
  const n = months.length;
  const series: number[][] = Array.from({ length: nAssets }, () => []);
  for (const m of months) {
    for (let a = 0; a < nAssets; a++) {
      series[a].push(m.returns[a]);
    }
  }
  const means = series.map(s => s.reduce((acc, x) => acc + x, 0) / n);
  const mat: number[][] = Array.from({ length: nAssets }, () => Array(nAssets).fill(0));
  for (let i = 0; i < nAssets; i++) {
    for (let j = i; j < nAssets; j++) {
      if (i === j) {
        mat[i][j] = 1;
      } else {
        let cov = 0, si = 0, sj = 0;
        for (let t = 0; t < n; t++) {
          const di = series[i][t] - means[i];
          const dj = series[j][t] - means[j];
          cov += di * dj;
          si += di * di;
          sj += dj * dj;
        }
        const r = si === 0 || sj === 0 ? 0 : cov / Math.sqrt(si * sj);
        mat[i][j] = r;
        mat[j][i] = r;
      }
    }
  }
  return mat;
}
/**
 * Historical VaR and CVaR at given confidence (e.g. 0.95 or 0.99).
 * Input: monthly portfolio returns (decimal).
 * Returns { var, cvar } as positive loss magnitudes.
 */
export function tailRisk(
  returns: number[],
  confidence: number
): { var: number; cvar: number } {
  if (returns.length === 0) return { var: 0, cvar: 0 };
  const sorted = [...returns].sort((a, b) => a - b); // ascending (worst first)
  const cutoffIdx = Math.floor((1 - confidence) * sorted.length);
  const varValue = -sorted[Math.max(cutoffIdx, 0)];
  // CVaR: mean of losses beyond VaR (the tail)
  const tail = sorted.slice(0, Math.max(cutoffIdx, 1));
  const cvar = tail.length > 0
    ? -tail.reduce((s, x) => s + x, 0) / tail.length
    : varValue;
  return { var: Math.max(varValue, 0), cvar: Math.max(cvar, 0) };
}
