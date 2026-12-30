import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateExpression, formatCompletedExpression, formatNumber } from './calcEngine';
import { convertUnit } from './converters';
import { calculateLoan, calculateCompound, formatCurrency } from './finance';

test('basic arithmetic and operator precedence', () => {
  assert.deepEqual(evaluateExpression('125 × 8 + 45'), {
    ok: true,
    value: 1045,
    formatted: '1,045',
  });
  assert.deepEqual(evaluateExpression('2 + 3 * 4'), {
    ok: true,
    value: 14,
    formatted: '14',
  });
  assert.deepEqual(evaluateExpression('(2 + 3) * 4'), {
    ok: true,
    value: 20,
    formatted: '20',
  });
  assert.deepEqual(evaluateExpression('0.1 + 0.2'), {
    ok: true,
    value: 0.3,
    formatted: '0.3',
  });
});

test('exponents, factorial, percentage, and implicit multiplication', () => {
  assert.equal(evaluateExpression('2^3^2').ok && (evaluateExpression('2^3^2') as { value: number }).value, 512);
  assert.equal((evaluateExpression('5!') as { value: number }).value, 120);
  assert.equal((evaluateExpression('50%') as { value: number }).value, 0.5);
  assert.equal((evaluateExpression('2(3+4)') as { value: number }).value, 14);
  assert.equal((evaluateExpression('3√9') as { value: number }).value, 9);
  assert.equal((evaluateExpression('2^-3') as { value: number }).value, 0.125);
});

test('scientific functions respect DEG and RAD modes', () => {
  const sin30Deg = evaluateExpression('sin(30)', { angleMode: 'DEG' });
  assert.equal(sin30Deg.ok, true);
  if (sin30Deg.ok) assert.equal(sin30Deg.value, 0.5);

  const cosPiRad = evaluateExpression('cos(π)', { angleMode: 'RAD' });
  assert.equal(cosPiRad.ok, true);
  if (cosPiRad.ok) assert.equal(cosPiRad.value, -1);

  const tan90 = evaluateExpression('tan(90)', { angleMode: 'DEG' });
  assert.equal(tan90.ok, false);
  if (!tan90.ok) assert.equal(tan90.error, 'Undefined');

  const log100 = evaluateExpression('log(100)');
  assert.equal(log100.ok, true);
  if (log100.ok) assert.equal(log100.value, 2);

  // Auto-closes unclosed paren
  const unclosed = evaluateExpression('sin(30');
  assert.equal(unclosed.ok, true);
  if (unclosed.ok) assert.equal(unclosed.value, 0.5);
});

test('division by zero and domain errors fail gracefully', () => {
  const divZero = evaluateExpression('1 ÷ 0');
  assert.equal(divZero.ok, false);
  if (!divZero.ok) assert.equal(divZero.error, 'Cannot divide by zero');

  const sqrtNeg = evaluateExpression('sqrt(-4)');
  assert.equal(sqrtNeg.ok, false);

  const lnZero = evaluateExpression('ln(0)');
  assert.equal(lnZero.ok, false);
});

test('number formatting handles grouping and scientific notation', () => {
  assert.equal(formatNumber(1234567.89), '1,234,567.89');
  assert.equal(formatNumber(-4200), '−4,200');
  assert.equal(formatNumber(0), '0');
  assert.match(formatNumber(1e15), /e\+15/);
});

test('unit conversions across linear and affine scales', () => {
  assert.ok(Math.abs(convertUnit(100, 'length', 'km', 'mi') - 62.137119) < 0.001);
  assert.ok(Math.abs(convertUnit(100, 'temperature', 'c', 'f') - 212) < 0.0001);
  assert.ok(Math.abs(convertUnit(32, 'temperature', 'f', 'c') - 0) < 0.0001);
  assert.ok(Math.abs(convertUnit(0, 'temperature', 'c', 'k') - 273.15) < 0.0001);
  assert.equal(convertUnit(1, 'data', 'gb', 'mb'), 1000);
  assert.equal(convertUnit(2, 'time', 'hr', 'min'), 120);
});

test('loan and compound interest calculations', () => {
  const loan = calculateLoan({ principal: 300000, annualRatePercent: 6, years: 30 });
  assert.ok(Math.abs(loan.monthlyPayment - 1798.65) < 0.5);
  assert.equal(loan.schedule.length, 30);
  assert.ok(loan.schedule[29].endingBalance < 0.01);

  const zeroLoan = calculateLoan({ principal: 12000, annualRatePercent: 0, years: 1 });
  assert.equal(zeroLoan.monthlyPayment, 1000);
  assert.equal(zeroLoan.totalInterest, 0);

  const compound = calculateCompound({
    initialPrincipal: 10000,
    monthlyContribution: 0,
    annualRatePercent: 10,
    years: 10,
    frequency: 1,
  });
  assert.ok(Math.abs(compound.futureValue - 25937.42) < 1);
  assert.equal(compound.schedule.length, 10);
  assert.equal(formatCurrency(0, true), '$0');
  assert.equal(formatCompletedExpression('sin(30'), 'sin(30)');
  assert.equal(formatCompletedExpression('125*8+45'), '125 × 8 + 45');
  assert.equal(formatCompletedExpression('10-3'), '10 − 3');
  assert.equal(formatCompletedExpression('-5*2'), '−5 × 2');
});
