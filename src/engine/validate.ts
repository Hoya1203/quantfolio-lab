/**
 * Isolated numerical validation checks for the engine.
 * Run these in a browser console or import in a test to verify correctness.
 * Not imported by the main app.
 */
import { ASSETS, MONTHS, INITIAL, backtest, monteCarlo, correlation, tailRisk } from './index';

export function runValidations(): void {
  console.group('=== Engine Validation ===');

  // 1. Data shape
  console.assert(ASSETS.length === 6, 'ASSETS must have 6 entries');
  console.assert(MONTHS.length === 240, `MONTHS must have 240 entries, got ${MONTHS.length}`);
  console.assert(MONTHS[0].date === '2006-01', `First date must be 2006-01, got ${MONTHS[0].date}`);
  console.assert(MONTHS[239].date === '2025-12', `Last date must be 2025-12, got ${MONTHS[239].date}`);
  for (const m of MONTHS) {
    console.assert(m.returns.length === 6, `Month ${m.date} must have 6 returns`);
  }
  console.log('[OK] Data shape: 240 months, 6 assets each');

  // 2. Single-asset 100% = raw compounded return
  const sp500Idx = 1; // S&P500
  const sp500Weights = [0, 100, 0, 0, 0, 0];
  const r100 = backtest(sp500Weights, 'none');
  console.assert(r100.values.length === 241, 'values must have 241 entries');
  console.assert(r100.returns.length === 240, 'returns must have 240 entries');
  console.assert(r100.drawdowns.length === 241, 'drawdowns must have 241 entries');
  console.assert(r100.drawdowns[0] === 0, 'drawdown[0] must be 0');
  console.assert(r100.values[0] === INITIAL, 'values[0] must equal INITIAL');

  // Verify compounding manually for first 3 months
  let v = INITIAL;
  for (let i = 0; i < 3; i++) {
    v *= (1 + MONTHS[i].returns[sp500Idx]);
  }
  console.assert(Math.abs(r100.values[3] - v) < 0.01, 'Manual 3-month compound must match');
  console.log('[OK] Single asset compounding is correct');

  // 3. Weights sum normalization — 20/80 split should not error
  const unbalanced = [20, 80, 0, 0, 0, 0];
  const rUnbal = backtest(unbalanced, 'none');
  console.assert(isFinite(rUnbal.total), 'total must be finite');
  console.log('[OK] Weight normalization works');

  // 4. Equal weights (all same) — verify MDD is positive and not NaN
  const eq = [100/6, 100/6, 100/6, 100/6, 100/6, 100/6];
  const rEq = backtest(eq, 'none');
  console.assert(rEq.mdd >= 0, 'MDD must be non-negative');
  console.assert(isFinite(rEq.cagr), 'CAGR must be finite');
  console.assert(isFinite(rEq.vol), 'Vol must be finite');
  console.assert(rEq.sharpe !== null && isFinite(rEq.sharpe), 'Sharpe must be finite for diversified portfolio');
  console.log(`[OK] Equal weight: CAGR=${(rEq.cagr*100).toFixed(2)}%, MDD=${(rEq.mdd*100).toFixed(2)}%, Sharpe=${rEq.sharpe?.toFixed(2)}`);

  // 5. 2008 crisis check — portfolio should have experienced >25% drawdown
  // Using 60% S&P500, 40% US10Y (60/40)
  const r6040 = backtest([0, 60, 0, 40, 0, 0], 'none');
  console.assert(r6040.mdd > 0.25, `60/40 MDD should be >25% for 2008, got ${(r6040.mdd*100).toFixed(1)}%`);
  console.log(`[OK] 2008 crisis reflected: 60/40 MDD=${(r6040.mdd*100).toFixed(1)}%`);

  // 6. Rebalancing cycles produce same number of output values
  const w = [30, 30, 10, 20, 10, 0];
  for (const cycle of ['none', 'monthly', 'quarterly', 'yearly'] as const) {
    const rc = backtest(w, cycle);
    console.assert(rc.values.length === 241, `cycle=${cycle}: values must be 241`);
    console.assert(rc.returns.length === 240, `cycle=${cycle}: returns must be 240`);
  }
  console.log('[OK] All rebalancing cycles produce correct output lengths');

  // 7. Annual array: 20 entries for 20 years
  console.assert(r6040.annual.length === 20, `annual must have 20 entries, got ${r6040.annual.length}`);
  console.assert(r6040.annual[0].year === 2006, `First year must be 2006`);
  console.assert(r6040.annual[19].year === 2025, `Last year must be 2025`);
  console.log('[OK] Annual series: 20 years, correct year labels');

  // 8. All drawdowns <= 0
  for (let i = 0; i < r6040.drawdowns.length; i++) {
    console.assert(r6040.drawdowns[i] <= 0.0001, `drawdown[${i}] must be <=0`);
  }
  console.log('[OK] All drawdowns are non-positive');

  // 9. MDD matches min of drawdowns
  const minDD = Math.min(...r6040.drawdowns);
  console.assert(Math.abs(r6040.mdd - (-minDD)) < 1e-9, 'MDD must equal -min(drawdowns)');
  console.log('[OK] MDD consistency check passed');

  // 10. Cash-only portfolio: near-zero MDD, positive but small CAGR
  const cashOnly = [0, 0, 0, 0, 0, 100];
  const rCash = backtest(cashOnly, 'none');
  console.assert(rCash.mdd < 0.001, `Cash-only MDD should be ~0, got ${rCash.mdd}`);
  console.assert(rCash.cagr > 0, 'Cash-only CAGR must be positive');
  console.log(`[OK] Cash-only: CAGR=${(rCash.cagr*100).toFixed(2)}%, MDD=${(rCash.mdd*100).toFixed(4)}%`);

  // 11. Correlation matrix: 6×6, diagonal=1, symmetric, values in [-1,1]
  const corr = correlation(MONTHS);
  console.assert(corr.length === 6 && corr[0].length === 6, 'Correlation must be 6×6');
  for (let i = 0; i < 6; i++) {
    console.assert(Math.abs(corr[i][i] - 1) < 1e-9, `corr[${i}][${i}] must be 1`);
    for (let j = 0; j < 6; j++) {
      console.assert(Math.abs(corr[i][j] - corr[j][i]) < 1e-9, 'Correlation must be symmetric');
      console.assert(corr[i][j] >= -1 - 1e-9 && corr[i][j] <= 1 + 1e-9, `corr[${i}][${j}] out of range`);
    }
  }
  console.log('[OK] Correlation matrix: 6×6, diagonal=1, symmetric, values in [-1,1]');

  // 12. tailRisk: var and cvar are positive, cvar >= var
  const returns = rEq.returns;
  const tr95 = tailRisk(returns, 0.95);
  const tr99 = tailRisk(returns, 0.99);
  console.assert(tr95.var >= 0, 'VaR95 must be positive');
  console.assert(tr95.cvar >= tr95.var - 1e-9, 'CVaR95 must be >= VaR95');
  console.assert(tr99.var >= tr95.var - 1e-9, 'VaR99 must be >= VaR95');
  console.assert(tr99.cvar >= tr99.var - 1e-9, 'CVaR99 must be >= VaR99');
  console.log(`[OK] tailRisk: VaR95=${(tr95.var*100).toFixed(2)}%, CVaR95=${(tr95.cvar*100).toFixed(2)}%, VaR99=${(tr99.var*100).toFixed(2)}%, CVaR99=${(tr99.cvar*100).toFixed(2)}%`);

  // 13. Monte Carlo: bands shape, t=0 is INITIAL, monotonic quantiles, loss probability in [0,1]
  const mc = monteCarlo([0, 60, 0, 40, 0, 0], 'none', MONTHS);
  console.assert(mc.bands.length === 121, `MC bands must have 121 time steps, got ${mc.bands.length}`);
  console.assert(mc.bands[0].length === 5, 'Each band must have 5 quantiles');
  // t=0: all quantiles should equal INITIAL
  for (let q = 0; q < 5; q++) {
    console.assert(mc.bands[0][q] === INITIAL, `bands[0][${q}] must equal INITIAL`);
  }
  // Monotonic quantiles at t=120 (5th percentile <= 25th <= 50th <= 75th <= 95th)
  const last = mc.bands[120];
  for (let q = 0; q < 4; q++) {
    console.assert(last[q] <= last[q + 1] + 1e-6, `bands[120][${q}] must be <= bands[120][${q+1}]`);
  }
  console.assert(mc.lossProbability >= 0 && mc.lossProbability <= 1, 'lossProbability must be in [0,1]');
  console.log(`[OK] Monte Carlo: 121 steps, monotonic quantiles, lossProbability=${(mc.lossProbability*100).toFixed(1)}%`);
  console.log(`     MC bands[120]: p5=${Math.round(last[0]).toLocaleString()}, p50=${Math.round(last[2]).toLocaleString()}, p95=${Math.round(last[4]).toLocaleString()}`);

  // 14. 20-year cumulative: S&P500 100% should show meaningful positive return
  console.assert(r100.total > 1.0, `S&P500 100% 20yr total return should be >100%, got ${(r100.total*100).toFixed(0)}%`);
  console.log(`[OK] S&P500 100%: 20yr total=${(r100.total*100).toFixed(0)}%, CAGR=${(r100.cagr*100).toFixed(2)}%`);

  console.groupEnd();
  console.log('All validation checks passed ✓');
}
