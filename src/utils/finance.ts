export interface LoanInput {
  principal: number;
  annualRatePercent: number;
  years: number;
}

export interface LoanYearRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  endingBalance: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
}

export interface LoanSummary {
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  schedule: LoanYearRow[];
}

export function calculateLoan(input: LoanInput): LoanSummary {
  const principal = Math.max(0, Number.isFinite(input.principal) ? input.principal : 0);
  const annualRate = Math.max(0, Number.isFinite(input.annualRatePercent) ? input.annualRatePercent : 0);
  const years = Math.max(1, Math.min(50, Math.round(Number.isFinite(input.years) ? input.years : 1)));

  const totalMonths = years * 12;
  const monthlyRate = annualRate / 100 / 12;

  let monthlyPayment = 0;
  if (principal > 0) {
    if (monthlyRate === 0) {
      monthlyPayment = principal / totalMonths;
    } else {
      const factor = Math.pow(1 + monthlyRate, totalMonths);
      monthlyPayment = (principal * (monthlyRate * factor)) / (factor - 1);
    }
  }

  let balance = principal;
  let cumulativePrincipal = 0;
  let cumulativeInterest = 0;
  const schedule: LoanYearRow[] = [];

  for (let year = 1; year <= years; year++) {
    let yearPrincipal = 0;
    let yearInterest = 0;

    for (let month = 1; month <= 12; month++) {
      const interestForMonth = balance * monthlyRate;
      const principalForMonth = Math.min(balance, Math.max(0, monthlyPayment - interestForMonth));
      yearInterest += interestForMonth;
      yearPrincipal += principalForMonth;
      balance = Math.max(0, balance - principalForMonth);
    }

    cumulativePrincipal += yearPrincipal;
    cumulativeInterest += yearInterest;

    schedule.push({
      year,
      principalPaid: yearPrincipal,
      interestPaid: yearInterest,
      endingBalance: balance,
      cumulativePrincipal,
      cumulativeInterest,
    });
  }

  const totalPayment = monthlyPayment * totalMonths;
  const totalInterest = Math.max(0, totalPayment - principal);

  return {
    monthlyPayment,
    totalPayment,
    totalInterest,
    schedule,
  };
}

export type CompoundFrequency = 1 | 4 | 12 | 365;

export interface CompoundInput {
  initialPrincipal: number;
  monthlyContribution: number;
  annualRatePercent: number;
  years: number;
  frequency: CompoundFrequency;
}

export interface CompoundYearRow {
  year: number;
  contributions: number;
  interestEarned: number;
  totalBalance: number;
}

export interface CompoundSummary {
  futureValue: number;
  totalContributions: number;
  totalInterest: number;
  schedule: CompoundYearRow[];
}

export function calculateCompound(input: CompoundInput): CompoundSummary {
  const initial = Math.max(0, Number.isFinite(input.initialPrincipal) ? input.initialPrincipal : 0);
  const monthly = Math.max(0, Number.isFinite(input.monthlyContribution) ? input.monthlyContribution : 0);
  const rate = Math.max(0, Number.isFinite(input.annualRatePercent) ? input.annualRatePercent : 0) / 100;
  const years = Math.max(1, Math.min(50, Math.round(Number.isFinite(input.years) ? input.years : 1)));
  const n = input.frequency;

  // Simulate month-by-month with effective monthly rate derived from compounding frequency
  const effectiveMonthlyRate = rate === 0 ? 0 : Math.pow(1 + rate / n, n / 12) - 1;

  let balance = initial;
  let totalContributions = initial;
  const schedule: CompoundYearRow[] = [];

  for (let year = 1; year <= years; year++) {
    for (let month = 1; month <= 12; month++) {
      balance = balance * (1 + effectiveMonthlyRate) + monthly;
      totalContributions += monthly;
    }
    schedule.push({
      year,
      contributions: totalContributions,
      interestEarned: Math.max(0, balance - totalContributions),
      totalBalance: balance,
    });
  }

  return {
    futureValue: balance,
    totalContributions,
    totalInterest: Math.max(0, balance - totalContributions),
    schedule,
  };
}

export function formatCurrency(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '$0';
  if (compact) {
    if (value === 0) return '$0';
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(value >= 10_000 ? 0 : 1)}k`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Math.abs(value) < 1000 ? 2 : 0,
  }).format(value);
}
