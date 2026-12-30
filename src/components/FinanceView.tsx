import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  type CompoundFrequency,
  calculateCompound,
  calculateLoan,
  formatCurrency,
} from '../utils/finance';

type FinanceTab = 'loan' | 'compound';

interface ChartPoint {
  year: number;
  primary: number; // Contributions (compound) or Cumulative Principal (loan)
  secondary: number; // Interest Earned (compound) or Cumulative Interest (loan)
  total: number;
}

function StackedGrowthChart({
  data,
  primaryLabel,
  secondaryLabel,
}: {
  data: ChartPoint[];
  primaryLabel: string;
  secondaryLabel: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 620;
  const height = 220;
  const pad = { top: 16, right: 14, bottom: 28, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxTotal = Math.max(1, ...data.map((d) => d.total));
  const xAt = (i: number) =>
    data.length <= 1 ? pad.left + plotW : pad.left + (i / (data.length - 1)) * plotW;
  const yAt = (val: number) => pad.top + plotH - (val / maxTotal) * plotH;

  const totalPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(d.total).toFixed(1)}`)
    .join(' ');
  const totalArea = `${totalPath} L ${xAt(data.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const primaryPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(d.primary).toFixed(1)}`)
    .join(' ');
  const primaryArea = `${primaryPath} L ${xAt(data.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.5, 1].map((t) => maxTotal * t);
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-light dark:text-muted-dark">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-ink-light/70 dark:bg-ink-dark/70" />
            {primaryLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-accent dark:bg-accent-dark" />
            {secondaryLabel}
          </span>
        </div>
        {activePoint ? (
          <div className="font-mono tabular-nums text-ink-light dark:text-ink-dark">
            Yr {activePoint.year}: {formatCurrency(activePoint.total)} ({primaryLabel}{' '}
            {formatCurrency(activePoint.primary, true)} · {secondaryLabel}{' '}
            {formatCurrency(activePoint.secondary, true)})
          </div>
        ) : (
          <span>Hover chart to inspect year</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`${primaryLabel} and ${secondaryLabel} over time`}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Horizontal grid lines */}
        {yTicks.map((tick) => {
          const y = yAt(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                className="stroke-border-light dark:stroke-border-dark"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-muted-light dark:fill-muted-dark font-mono text-[10px]"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {/* Stacked Interest (top area) */}
        <path
          d={totalArea}
          className="fill-accent/20 dark:fill-accent-dark/25"
        />
        <path
          d={totalPath}
          fill="none"
          className="stroke-accent dark:stroke-accent-dark"
          strokeWidth="2"
        />

        {/* Principal / Contributions base area */}
        <path
          d={primaryArea}
          className="fill-ink-light/12 dark:fill-ink-dark/15"
        />
        <path
          d={primaryPath}
          fill="none"
          className="stroke-ink-light/70 dark:stroke-ink-dark/70"
          strokeWidth="1.5"
        />

        {/* X axis ticks */}
        {[0, Math.floor((data.length - 1) / 2), data.length - 1]
          .filter((v, i, a) => v >= 0 && a.indexOf(v) === i)
          .map((idx) => (
            <text
              key={idx}
              x={xAt(idx)}
              y={height - 6}
              textAnchor={idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle'}
              className="fill-muted-light dark:fill-muted-dark font-mono text-[10px]"
            >
              Yr {data[idx].year}
            </text>
          ))}

        {/* Hover crosshair */}
        {hoverIdx !== null && data[hoverIdx] && (
          <g>
            <line
              x1={xAt(hoverIdx)}
              x2={xAt(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              className="stroke-ink-light/30 dark:stroke-ink-dark/30"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={xAt(hoverIdx)}
              cy={yAt(data[hoverIdx].total)}
              r="4"
              className="fill-accent dark:fill-accent-dark stroke-surface-light dark:stroke-surface-dark"
              strokeWidth="2"
            />
            <circle
              cx={xAt(hoverIdx)}
              cy={yAt(data[hoverIdx].primary)}
              r="3.5"
              className="fill-ink-light dark:fill-ink-dark stroke-surface-light dark:stroke-surface-dark"
              strokeWidth="2"
            />
          </g>
        )}

        {/* Invisible hit slices */}
        {data.map((d, i) => {
          const sliceW = data.length <= 1 ? plotW : plotW / (data.length - 1);
          return (
            <rect
              key={d.year}
              x={xAt(i) - sliceW / 2}
              y={pad.top}
              width={sliceW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>
    </div>
  );
}

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  onChange: (value: number) => void;
}

function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  onChange,
}: SliderFieldProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-4">
        <label
          htmlFor={id}
          className="text-sm font-medium text-ink-light dark:text-ink-dark"
        >
          {label}
        </label>
        <div className="flex items-center gap-1 rounded-lg bg-canvas-light dark:bg-canvas-dark border border-border-light dark:border-border-dark px-2.5 py-1.5">
          {prefix && (
            <span className="text-xs font-mono text-muted-light dark:text-muted-dark">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type="number"
            min={0}
            step={step}
            value={value}
            onChange={(e) => {
              const next = Number(e.target.value);
              onChange(Number.isFinite(next) ? Math.max(0, next) : 0);
            }}
            className="w-24 bg-transparent text-right text-sm font-mono font-medium tabular-nums text-ink-light dark:text-ink-dark focus:outline-none"
          />
          {suffix && (
            <span className="text-xs font-mono text-muted-light dark:text-muted-dark">
              {suffix}
            </span>
          )}
        </div>
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, var(--color-accent) ${Math.min(
            100,
            Math.max(0, ((value - min) / Math.max(1e-9, max - min)) * 100)
          )}%, rgba(128,128,128,0.22) ${Math.min(
            100,
            Math.max(0, ((value - min) / Math.max(1e-9, max - min)) * 100)
          )}%)`,
        }}
        className="kalkyl-slider w-full"
      />
    </div>
  );
}

export function FinanceView() {
  const [tab, setTab] = useState<FinanceTab>('loan');
  const [showSchedule, setShowSchedule] = useState(false);

  // Loan inputs
  const [loanPrincipal, setLoanPrincipal] = useState(350000);
  const [loanRate, setLoanRate] = useState(6.25);
  const [loanYears, setLoanYears] = useState(30);

  // Compound inputs
  const [initialPrincipal, setInitialPrincipal] = useState(15000);
  const [monthlyContribution, setMonthlyContribution] = useState(500);
  const [compoundRate, setCompoundRate] = useState(7);
  const [compoundYears, setCompoundYears] = useState(20);
  const [frequency, setFrequency] = useState<CompoundFrequency>(12);

  const loan = useMemo(
    () =>
      calculateLoan({
        principal: loanPrincipal,
        annualRatePercent: loanRate,
        years: loanYears,
      }),
    [loanPrincipal, loanRate, loanYears]
  );

  const compound = useMemo(
    () =>
      calculateCompound({
        initialPrincipal,
        monthlyContribution,
        annualRatePercent: compoundRate,
        years: compoundYears,
        frequency,
      }),
    [initialPrincipal, monthlyContribution, compoundRate, compoundYears, frequency]
  );

  const loanChartData: ChartPoint[] = useMemo(
    () =>
      loan.schedule.map((row) => ({
        year: row.year,
        primary: row.cumulativePrincipal,
        secondary: row.cumulativeInterest,
        total: row.cumulativePrincipal + row.cumulativeInterest,
      })),
    [loan.schedule]
  );

  const compoundChartData: ChartPoint[] = useMemo(
    () =>
      compound.schedule.map((row) => ({
        year: row.year,
        primary: row.contributions,
        secondary: row.interestEarned,
        total: row.totalBalance,
      })),
    [compound.schedule]
  );

  const principalShare =
    tab === 'loan'
      ? loan.totalPayment > 0
        ? (loanPrincipal / loan.totalPayment) * 100
        : 100
      : compound.futureValue > 0
        ? (compound.totalContributions / compound.futureValue) * 100
        : 100;

  return (
    <div className="space-y-6">
      {/* Sub-mode switch */}
      <div
        role="tablist"
        aria-label="Financial calculator modes"
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-tray-light dark:bg-tray-dark border border-border-light/70 dark:border-border-dark"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'loan'}
          onClick={() => setTab('loan')}
          className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'loan'
              ? 'bg-surface-light dark:bg-surface-dark text-ink-light dark:text-ink-dark shadow-sm'
              : 'text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark'
          }`}
        >
          Loan & Mortgage
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'compound'}
          onClick={() => setTab('compound')}
          className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'compound'
              ? 'bg-surface-light dark:bg-surface-dark text-ink-light dark:text-ink-dark shadow-sm'
              : 'text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark'
          }`}
        >
          Compound Interest
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        {/* Controls */}
        <section
          aria-label="Parameters"
          className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-6 space-y-6"
        >
          {tab === 'loan' ? (
            <>
              <SliderField
                id="loan-principal"
                label="Loan amount"
                value={loanPrincipal}
                min={10000}
                max={1500000}
                step={5000}
                prefix="$"
                onChange={setLoanPrincipal}
              />
              <SliderField
                id="loan-rate"
                label="Interest rate"
                value={loanRate}
                min={0}
                max={15}
                step={0.125}
                suffix="%"
                onChange={setLoanRate}
              />
              <SliderField
                id="loan-years"
                label="Loan term"
                value={loanYears}
                min={1}
                max={40}
                step={1}
                suffix="yr"
                onChange={(v) => setLoanYears(Math.max(1, Math.min(50, Math.round(v))))}
              />
            </>
          ) : (
            <>
              <SliderField
                id="compound-initial"
                label="Initial deposit"
                value={initialPrincipal}
                min={0}
                max={250000}
                step={1000}
                prefix="$"
                onChange={setInitialPrincipal}
              />
              <SliderField
                id="compound-monthly"
                label="Monthly addition"
                value={monthlyContribution}
                min={0}
                max={5000}
                step={50}
                prefix="$"
                onChange={setMonthlyContribution}
              />
              <SliderField
                id="compound-rate"
                label="Annual return"
                value={compoundRate}
                min={0}
                max={18}
                step={0.25}
                suffix="%"
                onChange={setCompoundRate}
              />
              <SliderField
                id="compound-years"
                label="Time horizon"
                value={compoundYears}
                min={1}
                max={45}
                step={1}
                suffix="yr"
                onChange={(v) => setCompoundYears(Math.max(1, Math.min(50, Math.round(v))))}
              />
              <div className="space-y-2">
                <label
                  htmlFor="compound-frequency"
                  className="block text-sm font-medium text-ink-light dark:text-ink-dark"
                >
                  Compounding
                </label>
                <select
                  id="compound-frequency"
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value) as CompoundFrequency)}
                  className="w-full rounded-xl bg-canvas-light dark:bg-canvas-dark border border-border-light dark:border-border-dark px-3.5 py-2.5 text-sm text-ink-light dark:text-ink-dark focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
                >
                  <option value={1}>Annually</option>
                  <option value={4}>Quarterly</option>
                  <option value={12}>Monthly</option>
                  <option value={365}>Daily</option>
                </select>
              </div>
            </>
          )}
        </section>

        {/* Summary & Chart */}
        <section className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-border-light/70 dark:border-border-dark/70">
            <div>
              <p className="text-xs font-medium text-muted-light dark:text-muted-dark">
                {tab === 'loan' ? 'Monthly payment' : 'Estimated future value'}
              </p>
              <p
                data-testid="finance-primary-output"
                className="mt-1 text-4xl sm:text-5xl font-mono font-semibold tabular-nums tracking-tight text-ink-light dark:text-ink-dark"
              >
                {tab === 'loan'
                  ? formatCurrency(loan.monthlyPayment)
                  : formatCurrency(compound.futureValue)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 text-right">
              <div>
                <p className="text-xs text-muted-light dark:text-muted-dark">
                  {tab === 'loan' ? 'Total principal' : 'Contributions'}
                </p>
                <p className="mt-0.5 text-base sm:text-lg font-mono font-medium tabular-nums text-ink-light dark:text-ink-dark">
                  {tab === 'loan'
                    ? formatCurrency(loanPrincipal)
                    : formatCurrency(compound.totalContributions)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-light dark:text-muted-dark">
                  {tab === 'loan' ? 'Total interest' : 'Interest earned'}
                </p>
                <p className="mt-0.5 text-base sm:text-lg font-mono font-medium tabular-nums text-accent dark:text-accent-dark">
                  {tab === 'loan'
                    ? formatCurrency(loan.totalInterest)
                    : formatCurrency(compound.totalInterest)}
                </p>
              </div>
            </div>
          </div>

          {/* Ratio bar */}
          <div className="space-y-2">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-tray-light dark:bg-tray-dark">
              <div
                style={{ width: `${Math.min(100, Math.max(0, principalShare))}%` }}
                className="bg-ink-light/80 dark:bg-ink-dark/80 h-full transition-all duration-200"
              />
              <div className="bg-accent dark:bg-accent-dark h-full flex-1" />
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-muted-light dark:text-muted-dark">
              <span>
                {principalShare.toFixed(1)}% {tab === 'loan' ? 'principal' : 'contributed'}
              </span>
              <span>
                {(100 - principalShare).toFixed(1)}% interest
              </span>
            </div>
          </div>

          {/* SVG Area Chart */}
          <StackedGrowthChart
            data={tab === 'loan' ? loanChartData : compoundChartData}
            primaryLabel={tab === 'loan' ? 'Principal' : 'Contributions'}
            secondaryLabel="Interest"
          />

          {/* Expandable yearly table */}
          <div className="pt-2 border-t border-border-light/70 dark:border-border-dark/70">
            <button
              type="button"
              onClick={() => setShowSchedule((prev) => !prev)}
              aria-expanded={showSchedule}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-light dark:text-ink-dark hover:text-accent dark:hover:text-accent-dark transition-colors cursor-pointer"
            >
              {showSchedule ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  Hide yearly schedule
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  View yearly schedule
                </>
              )}
            </button>

            {showSchedule && (
              <div className="mt-4 overflow-x-auto max-h-[300px] overflow-y-auto">
                <table className="w-full text-xs font-mono tabular-nums">
                  <thead className="sticky top-0 bg-surface-light dark:bg-surface-dark border-b border-border-light dark:border-border-dark text-muted-light dark:text-muted-dark">
                    <tr>
                      <th className="py-2 text-left font-medium font-sans">Year</th>
                      <th className="py-2 text-right font-medium font-sans">
                        {tab === 'loan' ? 'Principal paid' : 'Total contributed'}
                      </th>
                      <th className="py-2 text-right font-medium font-sans">
                        {tab === 'loan' ? 'Interest paid' : 'Interest earned'}
                      </th>
                      <th className="py-2 text-right font-medium font-sans">
                        {tab === 'loan' ? 'Remaining balance' : 'Total balance'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light/50 dark:divide-border-dark/50">
                    {tab === 'loan'
                      ? loan.schedule.map((row) => (
                          <tr key={row.year}>
                            <td className="py-2 text-left text-muted-light dark:text-muted-dark">
                              {row.year}
                            </td>
                            <td className="py-2 text-right text-ink-light dark:text-ink-dark">
                              {formatCurrency(row.principalPaid)}
                            </td>
                            <td className="py-2 text-right text-accent dark:text-accent-dark">
                              {formatCurrency(row.interestPaid)}
                            </td>
                            <td className="py-2 text-right font-medium text-ink-light dark:text-ink-dark">
                              {formatCurrency(row.endingBalance)}
                            </td>
                          </tr>
                        ))
                      : compound.schedule.map((row) => (
                          <tr key={row.year}>
                            <td className="py-2 text-left text-muted-light dark:text-muted-dark">
                              {row.year}
                            </td>
                            <td className="py-2 text-right text-ink-light dark:text-ink-dark">
                              {formatCurrency(row.contributions)}
                            </td>
                            <td className="py-2 text-right text-accent dark:text-accent-dark">
                              {formatCurrency(row.interestEarned)}
                            </td>
                            <td className="py-2 text-right font-medium text-ink-light dark:text-ink-dark">
                              {formatCurrency(row.totalBalance)}
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
