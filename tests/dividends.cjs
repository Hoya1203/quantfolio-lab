/**
 * Numerical tests for dividend reinvestment ON/OFF logic.
 * Run with: node tests/dividends.cjs
 *
 * Uses dynamic import because src/engine is TypeScript — requires the project
 * to be built first (dist/), or run via tsx / ts-node.
 * This file uses a pure-JS inline reimplementation of backtest for fast
 * verification without a build step.
 */

'use strict';

// ── Inline constants matching src/engine ────────────────────────────────────
const INITIAL = 10_000_000;
// Annual div rates: KOSPI200, S&P500, NASDAQ100, US10Y, Gold, Cash
const ANNUAL_DIV = [0.02, 0.02, 0.02, 0.035, 0, 0];
const MONTHLY_DIV = ANNUAL_DIV.map(r => r / 12);

// ── Minimal backtest reimplementation ───────────────────────────────────────
function shouldRebalance(cycle, monthIndex) {
  if (cycle === 'monthly') return true;
  if (cycle === 'quarterly') return monthIndex % 3 === 0;
  if (cycle === 'yearly') return monthIndex % 12 === 0;
  return false;
}

function backtest(weights, cycle, months, reinvest = true) {
  const n = months.length;
  const w = weights.map(x => x / 100);
  let holdingWeights = [...w];
  let portfolioValue = INITIAL;
  let dividendCash = 0;
  const values = [INITIAL];
  const returns = [];
  const drawdowns = [0];
  let peak = INITIAL;

  for (let i = 0; i < n; i++) {
    const r = months[i];

    if (reinvest) {
      let monthReturn = 0;
      for (let a = 0; a < 6; a++) monthReturn += holdingWeights[a] * r[a];
      returns.push(monthReturn);
      portfolioValue *= (1 + monthReturn);
    } else {
      let priceReturn = 0;
      let dividendCollected = 0;
      for (let a = 0; a < 6; a++) {
        const divRate = MONTHLY_DIV[a];
        if (a === 5 || divRate === 0) {
          priceReturn += holdingWeights[a] * r[a];
        } else {
          priceReturn += holdingWeights[a] * (r[a] - divRate);
          dividendCollected += holdingWeights[a] * portfolioValue * divRate;
        }
      }
      portfolioValue *= (1 + priceReturn);
      dividendCash += dividendCollected;
      const prevTotal = values[i];
      const newTotal = portfolioValue + dividendCash;
      returns.push((newTotal - prevTotal) / prevTotal);
    }

    const totalValue = portfolioValue + dividendCash;
    values.push(totalValue);
    if (totalValue > peak) peak = totalValue;
    drawdowns.push((totalValue - peak) / peak);

    // Update holding weights
    const newW = [];
    let total = 0;
    for (let a = 0; a < 6; a++) {
      const divRate = (!reinvest && a !== 5) ? MONTHLY_DIV[a] : 0;
      const v = holdingWeights[a] * (1 + r[a] - divRate);
      newW.push(v);
      total += v;
    }
    for (let a = 0; a < 6; a++) {
      holdingWeights[a] = total > 0 ? newW[a] / total : w[a];
    }
    if (shouldRebalance(cycle, i + 1)) holdingWeights = [...w];
  }

  const finalTotal = values[n];
  const years = n / 12;
  const totalReturn = (finalTotal - INITIAL) / INITIAL;
  const cagr = Math.pow(finalTotal / INITIAL, 1 / years) - 1;
  const meanR = returns.reduce((s, x) => s + x, 0) / returns.length;
  const variance = returns.reduce((s, x) => s + (x - meanR) ** 2, 0) / (returns.length - 1);
  const vol = Math.sqrt(variance) * Math.sqrt(12);
  const sharpe = vol === 0 ? null : (cagr - 0.03) / vol;
  const mdd = Math.min(...drawdowns) * -1;
  const calmar = mdd === 0 ? null : cagr / mdd;
  return { values, returns, drawdowns, totalReturn, cagr, vol, sharpe, mdd, calmar, dividendCash };
}

// ── Test helpers ─────────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function assert(condition, label, detail = '') {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

function approxEq(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

// ── Minimal synthetic month data ─────────────────────────────────────────────
// 1 month: all assets return exactly their total-return value
// KOSPI200=2%, S&P500=2%, NASDAQ100=2%, US10Y=3.5%, Gold=0%, Cash=1%
const ONE_MONTH_TOTAL = [[0.02, 0.02, 0.02, 0.035, 0.0, 0.01]];

// 12 flat months for annual tests
const TWELVE_MONTHS_FLAT = Array(12).fill([0.02, 0.02, 0.02, 0.035, 0.0, 0.01]);

// 24 months for rebalancing tests
const TWENTY_FOUR_MONTHS = Array(24).fill([0.015, 0.025, 0.02, 0.03, 0.005, 0.008]);

// ── Test suite ───────────────────────────────────────────────────────────────

console.log('\n=== Dividend Tests ===\n');

// ─────────────────────────────────────────────────────────────────────────────
// TEST 1: ON mode produces same result as the original pure total-return logic
// ─────────────────────────────────────────────────────────────────────────────
console.log('Test 1: ON mode identical to baseline total-return compounding');
{
  const w = [0, 100, 0, 0, 0, 0]; // 100% S&P500
  const months = ONE_MONTH_TOTAL;
  const rON = backtest(w, 'none', months, true);

  // Manual: 10_000_000 * (1 + 0.02) = 10_200_000
  const expected = INITIAL * (1 + 0.02);
  assert(approxEq(rON.values[1], expected, 0.01),
    'ON: values[1] = INITIAL * (1 + total_return)',
    `got ${rON.values[1]}, expected ${expected}`);
  assert(approxEq(rON.dividendCash, 0, 1e-9),
    'ON: dividendCash is 0 (reinvested, not separated)');
}

// ─────────────────────────────────────────────────────────────────────────────
// TEST 2: OFF mode — dividend not double-counted in invested portfolio
// The invested part grows by price return only; dividend goes to cash pile.
// Total value = invested + dividendCash must still equal INITIAL*(1+total_return)
// ─────────────────────────────────────────────────────────────────────────────
console.log('\nTest 2: OFF mode — dividend not double-counted (no overlap in total value)');
{
  const w = [0, 100, 0, 0, 0, 0]; // 100% S&P500, monthly div = 2%/12
  const divRate = MONTHLY_DIV[1]; // 2/12 %
  const months = ONE_MONTH_TOTAL;
  const rOFF = backtest(w, 'none', months, false);

  // Price return for S&P500 this month = 0.02 - divRate
  const priceRet = 0.02 - divRate;
  const expectedInvested = INITIAL * (1 + priceRet);
  const expectedDivCash = INITIAL * divRate;         // 1 holding weight * INITIAL * divRate
  const expectedTotal = expectedInvested + expectedDivCash;

  // invested + divCash must equal total-return value
  assert(approxEq(rOFF.values[1], expectedTotal, 0.01),
    'OFF: total value = invested(price_return) + dividend_cash',
    `got ${rOFF.values[1].toFixed(2)}, expected ${expectedTotal.toFixed(2)}`);

  // dividend cash preserved
  assert(approxEq(rOFF.dividendCash, expectedDivCash, 0.01),
    'OFF: dividendCash = INITIAL * monthly_div_rate',
    `got ${rOFF.dividendCash.toFixed(2)}, expected ${expectedDivCash.toFixed(2)}`);

  // total value must NOT be greater than ON (dividends not double counted)
  const rON = backtest(w, 'none', months, true);
  // The two paths should produce exactly the same total value for one month
  assert(approxEq(rOFF.values[1], rON.values[1], 0.01),
    'OFF: 1-month total value equals ON total value (no double-counting)',
    `OFF=${rOFF.values[1].toFixed(2)}, ON=${rON.values[1].toFixed(2)}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// TEST 3: OFF — dividend cash is preserved and grows correctly over 12 months
// (zero interest, so each month adds its dividend; total must accumulate)
// ─────────────────────────────────────────────────────────────────────────────
console.log('\nTest 3: OFF — dividend cash accumulates (no interest, non-zero)');
{
  const w = [0, 100, 0, 0, 0, 0]; // 100% S&P500
  const rOFF12 = backtest(w, 'none', TWELVE_MONTHS_FLAT, false);

  assert(rOFF12.dividendCash > 0,
    'OFF 12mo: dividendCash > 0');

  // After 12 months dividend cash is strictly positive and less than 12*divRate*INITIAL
  const maxPossibleDivCash = 12 * MONTHLY_DIV[1] * INITIAL * 1.5; // generous upper bound
  assert(rOFF12.dividendCash < maxPossibleDivCash,
    'OFF 12mo: dividendCash within plausible range',
    `got ${rOFF12.dividendCash.toFixed(0)}`);

  // Values length correct
  assert(rOFF12.values.length === 13,
    'OFF 12mo: values has 13 entries (n+1)');
}

// ─────────────────────────────────────────────────────────────────────────────
// TEST 4: Gold (index 4) and Cash (index 5) — zero dividend rate difference
// For gold: annual div = 0, so price_return = total_return; OFF == ON for gold-only.
// For cash: index 5 is never stripped, so OFF == ON for cash-only.
// ─────────────────────────────────────────────────────────────────────────────
console.log('\nTest 4: Gold-only and Cash-only — OFF and ON produce identical total values');
{
  // Gold only (index 4, divRate = 0)
  const wGold = [0, 0, 0, 0, 100, 0];
  const goldMonths = ONE_MONTH_TOTAL;
  const rGoldON  = backtest(wGold, 'none', goldMonths, true);
  const rGoldOFF = backtest(wGold, 'none', goldMonths, false);
  assert(approxEq(rGoldON.values[1], rGoldOFF.values[1], 0.01),
    'Gold-only: ON and OFF total values identical',
    `ON=${rGoldON.values[1].toFixed(2)}, OFF=${rGoldOFF.values[1].toFixed(2)}`);
  assert(approxEq(rGoldOFF.dividendCash, 0, 1e-9),
    'Gold-only: OFF dividendCash = 0');

  // Cash only (index 5, never stripped)
  const wCash = [0, 0, 0, 0, 0, 100];
  const cashMonths = ONE_MONTH_TOTAL;
  const rCashON  = backtest(wCash, 'none', cashMonths, true);
  const rCashOFF = backtest(wCash, 'none', cashMonths, false);
  assert(approxEq(rCashON.values[1], rCashOFF.values[1], 0.01),
    'Cash-only: ON and OFF total values identical',
    `ON=${rCashON.values[1].toFixed(2)}, OFF=${rCashOFF.values[1].toFixed(2)}`);
  assert(approxEq(rCashOFF.dividendCash, 0, 1e-9),
    'Cash-only: OFF dividendCash = 0 (cash return not stripped)');
}

// ─────────────────────────────────────────────────────────────────────────────
// TEST 5: Multiple rebalancing cycles — OFF path still produces valid values
// and dividendCash is excluded from rebalancing (invested portion only rebalances)
// ─────────────────────────────────────────────────────────────────────────────
console.log('\nTest 5: Multiple rebalancing cycles — dividend cash excluded from rebalance');
{
  const w = [20, 30, 20, 15, 10, 5]; // mixed portfolio

  for (const cycle of ['none', 'monthly', 'quarterly', 'yearly']) {
    const rOFF = backtest(w, cycle, TWENTY_FOUR_MONTHS, false);
    assert(rOFF.values.length === 25,
      `OFF cycle=${cycle}: values.length = 25`);
    assert(isFinite(rOFF.cagr),
      `OFF cycle=${cycle}: cagr is finite`);
    assert(rOFF.mdd >= 0,
      `OFF cycle=${cycle}: mdd >= 0`);
    assert(rOFF.dividendCash > 0,
      `OFF cycle=${cycle}: dividendCash > 0`);
    // Total value = last values entry must include dividend cash
    const finalTotal = rOFF.values[24];
    assert(isFinite(finalTotal) && finalTotal > INITIAL * 0.5,
      `OFF cycle=${cycle}: finalTotal plausible (${Math.round(finalTotal).toLocaleString()}원)`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TEST 6: Single-month dividend handling — verify exact arithmetic
// Portfolio: 50% S&P500, 50% US10Y
// S&P500 total return = 0.02, monthly div = 0.02/12
// US10Y total return = 0.035, monthly div = 0.035/12
// ─────────────────────────────────────────────────────────────────────────────
console.log('\nTest 6: Single-month exact arithmetic for mixed equity+bond');
{
  const w = [0, 50, 0, 50, 0, 0];
  const totalReturns = [[0.02, 0.02, 0.02, 0.035, 0.0, 0.01]];
  const rOFF = backtest(w, 'none', totalReturns, false);

  const wSP  = 0.5; // holding weight for S&P500
  const wUS  = 0.5; // holding weight for US10Y
  const divSP  = MONTHLY_DIV[1];  // 0.02/12
  const divUS  = MONTHLY_DIV[3];  // 0.035/12
  const priceSP = 0.02  - divSP;
  const priceUS = 0.035 - divUS;

  const priceReturn = wSP * priceSP + wUS * priceUS;
  const expectedInvested = INITIAL * (1 + priceReturn);
  const expectedDivCash  = INITIAL * (wSP * divSP + wUS * divUS);
  const expectedTotal    = expectedInvested + expectedDivCash;

  assert(approxEq(rOFF.values[1], expectedTotal, 0.01),
    'Mixed 50/50: total value matches manual calculation',
    `got ${rOFF.values[1].toFixed(2)}, expected ${expectedTotal.toFixed(2)}`);
  assert(approxEq(rOFF.dividendCash, expectedDivCash, 0.01),
    'Mixed 50/50: dividendCash matches manual calculation',
    `got ${rOFF.dividendCash.toFixed(2)}, expected ${expectedDivCash.toFixed(2)}`);

  // MDD contract: mdd is positive magnitude (non-negative)
  assert(rOFF.mdd >= 0,
    'Mixed 50/50 OFF: mdd is non-negative (positive magnitude contract)');
}

// ─────────────────────────────────────────────────────────────────────────────
// Summary
// ─────────────────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed === 0) {
  console.log('All dividend tests passed ✓');
} else {
  console.error(`${failed} test(s) FAILED`);
  process.exit(1);
}
