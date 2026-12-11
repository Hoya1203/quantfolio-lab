import { MonthData, MONTHS as DEFAULT_MONTHS, INITIAL } from './data';
export type Cycle = 'none' | 'monthly' | 'quarterly' | 'yearly';
export interface Result {
  values: number[];      // length n+1: initial + one per month (total portfolio value incl. dividend cash)
  returns: number[];     // length n: monthly portfolio returns (decimal), based on total value
  drawdowns: number[];   // length n+1: drawdown at each point (negative decimal), index 0 = 0
  annual: { year: number; value: number }[]; // end-of-year portfolio value per year
  total: number;         // total return decimal (e.g. 1.5 = 150%)
  cagr: number;          // annualized return decimal
  vol: number;           // annualized volatility decimal
  sharpe: number | null; // (cagr - 0.03) / vol, null if vol === 0
  mdd: number;           // maximum drawdown magnitude (positive decimal)
  calmar: number | null; // cagr / mdd, null if mdd === 0
}

// Annual dividend/coupon rates per asset (index matches ASSETS order):
// KOSPI200(0), S&P500(1), NASDAQ100(2), US10Y(3), Gold(4), Cash(5)
// Stocks: 2% pa, US10Y: 3.5% pa, Gold/Cash: 0%
const ANNUAL_DIV_RATES = [0.02, 0.02, 0.02, 0.035, 0, 0];
// Monthly divisor
const MONTHLY_DIV_RATES = ANNUAL_DIV_RATES.map(r => r / 12);

/**
 * weights: percent numbers summing to 100, length === ASSETS.length (6)
 * cycle: rebalancing frequency
 * months: monthly data
 * reinvest: true = reinvest dividends (classic total return), false = strip dividends to separate cash pile
 */
export function backtest(
  weights: number[],
  cycle: Cycle,
  months: MonthData[] = DEFAULT_MONTHS,
  reinvest = true
): Result {
  const n = months.length;
  const w = weights.map(x => x / 100); // normalize to decimals

  // Current portfolio holdings as fractions of current value
  let holdingWeights = [...w];
  let portfolioValue = INITIAL;

  // Separate dividend cash pile (only used when reinvest=false)
  // This cash earns no interest and is excluded from rebalancing
  let dividendCash = 0;

  const values: number[] = [INITIAL]; // total value = portfolioValue + dividendCash
  const returns: number[] = [];
  const drawdowns: number[] = [0];
  let peak = INITIAL;

  for (let i = 0; i < n; i++) {
    const r = months[i].returns; // length 6, these are TOTAL returns (price + dividends)

    if (reinvest) {
      // ── ON: original behaviour, total returns used directly ──────────────
      let monthReturn = 0;
      for (let a = 0; a < 6; a++) {
        monthReturn += holdingWeights[a] * r[a];
      }
      returns.push(monthReturn);
      portfolioValue = portfolioValue * (1 + monthReturn);
    } else {
      // ── OFF: strip dividend/coupon from total return ───────────────────
      // For each asset a:
      //   total_return[a] = price_return[a] + monthly_div_rate[a]
      //   price_return[a] = total_return[a] - monthly_div_rate[a]
      //
      // Cash asset (index 5) keeps its original total return untouched.
      // Dividend collected = holdingWeight[a] * portfolioValue * monthly_div_rate[a]
      // Those dividends go into dividendCash (no interest).
      // The invested portion grows by price_return only.

      let priceReturn = 0;
      let dividendCollected = 0;

      for (let a = 0; a < 6; a++) {
        const divRate = MONTHLY_DIV_RATES[a];
        if (a === 5 || divRate === 0) {
          // Cash asset: keep original return intact; no dividend stripping
          priceReturn += holdingWeights[a] * r[a];
        } else {
          // Strip dividend from total return
          const pRet = r[a] - divRate;
          priceReturn += holdingWeights[a] * pRet;
          dividendCollected += holdingWeights[a] * portfolioValue * divRate;
        }
      }

      // The invested portfolio grows by price return only
      portfolioValue = portfolioValue * (1 + priceReturn);
      // Dividends accumulate in separate pile (zero interest)
      dividendCash += dividendCollected;

      // Monthly return for the total portfolio (invested + dividend cash)
      const prevTotal = values[i]; // total value at start of month
      const newTotal = portfolioValue + dividendCash;
      const monthReturn = (newTotal - prevTotal) / prevTotal;
      returns.push(monthReturn);
    }

    // Total portfolio value = invested portion + dividend cash pile
    const totalValue = portfolioValue + dividendCash;
    values.push(totalValue);

    // Track peak and drawdown on TOTAL value
    if (totalValue > peak) peak = totalValue;
    const dd = (totalValue - peak) / peak; // negative or zero
    drawdowns.push(dd);

    // Update holding weights via drift then optionally rebalance
    // Note: drift and rebalancing apply only to the invested portfolio (portfolioValue),
    // the dividend cash pile is excluded from rebalancing.
    const newW: number[] = [];
    let total = 0;
    for (let a = 0; a < 6; a++) {
      const divRate = (!reinvest && a !== 5) ? MONTHLY_DIV_RATES[a] : 0;
      const effectiveReturn = r[a] - divRate;
      const v = holdingWeights[a] * (1 + effectiveReturn);
      newW.push(v);
      total += v;
    }
    for (let a = 0; a < 6; a++) {
      holdingWeights[a] = total > 0 ? newW[a] / total : w[a];
    }

    // Rebalance check (after applying this month's return)
    const monthIndex = i + 1; // 1-based month count
    if (shouldRebalance(cycle, monthIndex)) {
      holdingWeights = [...w];
    }
  }

  // Build annual series (total value)
  const annual: { year: number; value: number }[] = [];
  for (let yi = 0; yi < n / 12; yi++) {
    const monthEnd = (yi + 1) * 12;
    const year = parseInt(months[0].date.slice(0, 4)) + yi;
    annual.push({ year, value: values[monthEnd] });
  }

  // Metrics — all based on total portfolio value (values array)
  const finalTotal = values[n];
  const years = n / 12;
  const totalReturn = (finalTotal - INITIAL) / INITIAL;
  const cagr = Math.pow(finalTotal / INITIAL, 1 / years) - 1;
  const meanR = returns.reduce((s, x) => s + x, 0) / returns.length;
  const variance = returns.reduce((s, x) => s + Math.pow(x - meanR, 2), 0) / (returns.length - 1);
  const vol = Math.sqrt(variance) * Math.sqrt(12);
  const sharpe = vol === 0 ? null : (cagr - 0.03) / vol;
  const mdd = Math.min(...drawdowns) * -1; // positive magnitude
  const calmar = mdd === 0 ? null : cagr / mdd;

  return { values, returns, drawdowns, annual, total: totalReturn, cagr, vol, sharpe, mdd, calmar };
}

function shouldRebalance(cycle: Cycle, monthIndex: number): boolean {
  if (cycle === 'monthly') return true;
  if (cycle === 'quarterly') return monthIndex % 3 === 0;
  if (cycle === 'yearly') return monthIndex % 12 === 0;
  return false; // 'none'
}
