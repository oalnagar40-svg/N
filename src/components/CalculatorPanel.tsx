import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Copy, Delete } from 'lucide-react';
import {
  type AngleMode,
  evaluateExpression,
  formatCompletedExpression,
  formatNumber,
  getDisplayFontSizeClass,
  isExpressionCompleteForPreview,
  prettifyExpression,
} from '../utils/calcEngine';
import type { HistoryEntry } from '../utils/storage';
import { HistoryTape } from './HistoryTape';

interface CalculatorPanelProps {
  mode: 'standard' | 'scientific';
  angleMode: AngleMode;
  onToggleAngleMode: () => void;
  memory: number;
  onUpdateMemory: (next: number) => void;
  history: HistoryEntry[];
  onAddHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
  onLoadSampleHistory: () => void;
}

const OPERATOR_CHARS = new Set(['+', '-', '−', '*', '×', '/', '÷', '^']);

export function CalculatorPanel({
  mode,
  angleMode,
  onToggleAngleMode,
  memory,
  onUpdateMemory,
  history,
  onAddHistory,
  onDeleteHistory,
  onClearHistory,
  onLoadSampleHistory,
}: CalculatorPanelProps) {
  const [expression, setExpression] = useState<string>('');
  const [resultLine, setResultLine] = useState<string>('0');
  const [lastCompletedExpr, setLastCompletedExpr] = useState<string>('');
  const [lastAnswer, setLastAnswer] = useState<number>(0);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSecond, setIsSecond] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const livePreview = useMemo(() => {
    if (justEvaluated || errorMsg || !isExpressionCompleteForPreview(expression)) {
      return null;
    }
    const res = evaluateExpression(expression, { angleMode, lastAnswer });
    return res.ok ? res.formatted : null;
  }, [expression, angleMode, lastAnswer, justEvaluated, errorMsg]);

  const currentNumericValue = useMemo(() => {
    if (errorMsg) return null;
    if (justEvaluated || !expression) return lastAnswer;
    const res = evaluateExpression(expression, { angleMode, lastAnswer });
    return res.ok ? res.value : null;
  }, [expression, angleMode, lastAnswer, justEvaluated, errorMsg]);

  const appendToken = useCallback(
    (token: string, options?: { replaceOnEval?: boolean }) => {
      setErrorMsg(null);
      const isOp = OPERATOR_CHARS.has(token) || token === ' mod ';
      const isPostfix = token === '%' || token === '!';

      setExpression((prev) => {
        if (justEvaluated) {
          setJustEvaluated(false);
          if (isOp || isPostfix) {
            return `${formatNumber(lastAnswer, { plain: true })}${token}`;
          }
          if (options?.replaceOnEval === false) {
            return `${prev}${token}`;
          }
          return token;
        }

        // Prevent stacking two binary operators consecutively (except minus for negation)
        const trimmed = prev.trimEnd();
        const lastChar = trimmed[trimmed.length - 1];
        if (
          isOp &&
          token !== '−' &&
          token !== '-' &&
          trimmed.length > 0 &&
          OPERATOR_CHARS.has(lastChar)
        ) {
          return `${trimmed.slice(0, -1)}${token}`;
        }

        // Avoid duplicate decimal point in the same numeric segment
        if (token === '.') {
          const segments = prev.split(/[+\-−*×/÷^()%!\s]/);
          const currentSeg = segments[segments.length - 1] ?? '';
          if (currentSeg.includes('.')) return prev;
          if (!currentSeg) return `${prev}0.`;
        }

        if (prev === '0' && /^[0-9]$/.test(token)) {
          return token;
        }

        return `${prev}${token}`;
      });
    },
    [justEvaluated, lastAnswer]
  );

  const handleClear = useCallback(() => {
    setExpression('');
    setResultLine('0');
    setLastCompletedExpr('');
    setJustEvaluated(false);
    setErrorMsg(null);
  }, []);

  const handleBackspace = useCallback(() => {
    if (errorMsg) {
      setErrorMsg(null);
      setResultLine('0');
      return;
    }
    if (justEvaluated) {
      setJustEvaluated(false);
      setExpression('');
      setResultLine('0');
      setLastCompletedExpr('');
      return;
    }
    setExpression((prev) => {
      // Remove function token cleanly if cursor sits right after it
      const funcMatch = prev.match(/(asin|acos|atan|sinh|cosh|tanh|sqrt|cbrt|sin|cos|tan|abs|exp|log|ln|Ans)\(?$/);
      if (funcMatch) {
        return prev.slice(0, -funcMatch[0].length);
      }
      return prev.slice(0, -1);
    });
  }, [errorMsg, justEvaluated]);

  const handleToggleSign = useCallback(() => {
    setErrorMsg(null);
    if (justEvaluated) {
      const negated = -lastAnswer;
      setLastAnswer(negated);
      const formatted = formatNumber(negated);
      setResultLine(formatted);
      setExpression(formatNumber(negated, { plain: true }));
      return;
    }
    setExpression((prev) => {
      if (!prev) return '−';
      if (prev.startsWith('−(') && prev.endsWith(')')) {
        return prev.slice(2, -1);
      }
      // If bare number, toggle leading minus
      if (/^-?\d*\.?\d+$/.test(prev.replace('−', '-'))) {
        return prev.startsWith('−') || prev.startsWith('-') ? prev.slice(1) : `−${prev}`;
      }
      return `−(${prev})`;
    });
  }, [justEvaluated, lastAnswer]);

  const handleEvaluate = useCallback(() => {
    if (!expression.trim()) return;
    const pretty = formatCompletedExpression(expression);
    const result = evaluateExpression(expression, { angleMode, lastAnswer });

    if (!result.ok) {
      setErrorMsg(result.error);
      setLastCompletedExpr(pretty);
      setJustEvaluated(false);
      return;
    }

    setErrorMsg(null);
    setLastAnswer(result.value);
    setResultLine(result.formatted);
    setLastCompletedExpr(pretty);
    setJustEvaluated(true);

    onAddHistory({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression: pretty,
      result: result.formatted,
      rawValue: result.value,
      timestamp: Date.now(),
    });
  }, [expression, angleMode, lastAnswer, onAddHistory]);

  const handleCopyDisplay = useCallback(async () => {
    const textToCopy = errorMsg
      ? errorMsg
      : (justEvaluated ? resultLine : livePreview ?? (expression ? prettifyExpression(expression) : '0'))
          .replace(/,/g, '')
          .replace(/−/g, '-');
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  }, [errorMsg, justEvaluated, resultLine, livePreview, expression]);

  // Memory handlers
  const handleMemoryClear = () => onUpdateMemory(0);
  const handleMemoryRecall = () => {
    if (memory === 0) return;
    appendToken(formatNumber(memory, { plain: true }));
  };
  const handleMemoryAdd = () => {
    if (currentNumericValue === null) return;
    onUpdateMemory(memory + currentNumericValue);
  };
  const handleMemorySub = () => {
    if (currentNumericValue === null) return;
    onUpdateMemory(memory - currentNumericValue);
  };

  // Global keyboard shortcuts when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const { key } = e;
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        appendToken(key);
      } else if (key === '.') {
        e.preventDefault();
        appendToken('.');
      } else if (key === '+') {
        e.preventDefault();
        appendToken('+');
      } else if (key === '-') {
        e.preventDefault();
        appendToken('−');
      } else if (key === '*') {
        e.preventDefault();
        appendToken('×');
      } else if (key === '/') {
        e.preventDefault();
        appendToken('÷');
      } else if (key === '^') {
        e.preventDefault();
        appendToken('^');
      } else if (key === '%') {
        e.preventDefault();
        appendToken('%');
      } else if (key === '!') {
        e.preventDefault();
        appendToken('!');
      } else if (key === '(' || key === ')') {
        e.preventDefault();
        appendToken(key);
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (key === 'Escape' || key === 'Delete') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendToken, handleEvaluate, handleBackspace, handleClear]);

  // Display text calculation
  const primaryDisplayText = errorMsg
    ? errorMsg
    : justEvaluated
      ? resultLine
      : expression
        ? prettifyExpression(expression)
        : '0';

  const expressionDisplayText = errorMsg
    ? lastCompletedExpr
    : justEvaluated
      ? `${lastCompletedExpr} =`
      : '';

  const fontSizeClass = errorMsg
    ? 'text-2xl sm:text-3xl text-accent dark:text-accent-dark font-sans font-medium'
    : `${getDisplayFontSizeClass(primaryDisplayText)} font-mono font-medium text-ink-light dark:text-ink-dark`;

  const isSci = mode === 'scientific';
  const keyHeight = isSci ? 'h-12 sm:h-[48px]' : 'h-14 sm:h-[60px]';
  const numKeyClass = `calc-key ${keyHeight} rounded-xl bg-surface-light dark:bg-surface-dark text-ink-light dark:text-ink-dark text-xl font-medium font-mono tabular-nums border border-border-light/90 dark:border-border-dark hover:bg-canvas-light dark:hover:bg-[#22262d] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent select-none`;
  const fnKeyClass = `calc-key ${keyHeight} rounded-xl bg-tray-light dark:bg-tray-dark text-ink-light dark:text-ink-dark text-base font-medium border border-border-light/60 dark:border-border-dark/80 hover:bg-[#dfdfd8] dark:hover:bg-[#2a2e36] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent select-none`;
  const opKeyClass = `calc-key ${keyHeight} rounded-xl bg-[#deded7] dark:bg-[#282c34] text-ink-light dark:text-ink-dark text-2xl font-normal border border-border-light/60 dark:border-border-dark/80 hover:bg-[#d3d3cb] dark:hover:bg-[#323742] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent select-none`;
  const eqKeyClass = `calc-key ${keyHeight} rounded-xl bg-accent dark:bg-accent-dark text-white text-2xl font-medium hover:bg-accent-hover dark:hover:bg-accent-dark-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-light dark:focus-visible:outline-ink-dark select-none`;
  const sciKeyClass =
    'calc-key h-10 rounded-lg bg-tray-light/85 dark:bg-tray-dark/90 text-ink-light dark:text-ink-dark text-xs sm:text-sm font-medium border border-border-light/60 dark:border-border-dark/70 hover:bg-[#dfdfd8] dark:hover:bg-[#2c303a] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent select-none whitespace-nowrap';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-stretch">
      {/* Main Calculator Instrument */}
      <section
        aria-label={isSci ? 'Scientific calculator' : 'Standard calculator'}
        className={`rounded-2xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-4 sm:p-6 flex flex-col ${
          isSci ? 'gap-3.5' : 'gap-5'
        }`}
      >
        {/* Display Well */}
        <div
          data-testid="calc-display-well"
          className={`rounded-xl bg-canvas-light dark:bg-canvas-dark border border-border-light dark:border-border-dark px-5 sm:px-6 flex flex-col justify-between ${
            isSci ? 'py-3.5 min-h-[132px]' : 'py-4 sm:py-5 min-h-[152px] sm:min-h-[172px]'
          }`}
        >
          {/* Quiet unboxed top metadata row */}
          <div className="flex items-center justify-between gap-4 text-xs text-muted-light dark:text-muted-dark">
            <div className="flex items-center gap-2.5 min-w-0">
              {isSci ? (
                <button
                  type="button"
                  onClick={onToggleAngleMode}
                  aria-label={`Angle mode ${angleMode}, click to toggle`}
                  className="font-mono font-medium tracking-wide text-ink-light dark:text-ink-dark hover:text-accent dark:hover:text-accent-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded"
                >
                  {angleMode}
                </button>
              ) : (
                <span className="font-mono text-muted-light dark:text-muted-dark">
                  {memory !== 0 ? `M ${formatNumber(memory)}` : ''}
                </span>
              )}
              {isSci && memory !== 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums truncate">
                    M {formatNumber(memory)}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleCopyDisplay}
                aria-label={copied ? 'Copied' : 'Copy display value'}
                title={copied ? 'Copied' : 'Copy value'}
                className="p-1.5 rounded-lg text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark hover:bg-tray-light dark:hover:bg-tray-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                title="Backspace"
                className="p-1.5 rounded-lg text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark hover:bg-tray-light dark:hover:bg-tray-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Expression & Main Readout */}
          <div className="mt-4 flex flex-col items-end justify-end overflow-hidden">
            <div
              data-testid="calc-expression"
              className="min-h-[20px] w-full text-right text-sm font-mono tabular-nums text-muted-light dark:text-muted-dark truncate"
            >
              {expressionDisplayText}
            </div>
            <div
              data-testid="calc-display"
              role="status"
              aria-live="polite"
              className={`mt-1 w-full text-right leading-none tracking-tight tabular-nums break-all select-all ${fontSizeClass}`}
            >
              {primaryDisplayText}
            </div>
            <div
              data-testid="calc-preview"
              className="mt-2 min-h-[20px] w-full text-right text-sm font-mono tabular-nums text-muted-light dark:text-muted-dark truncate"
            >
              {livePreview !== null ? `= ${livePreview}` : ''}
            </div>
          </div>
        </div>

        {/* Memory & Utility Row */}
        <div className="grid grid-cols-5 gap-2">
          {[
            { label: 'MC', onClick: handleMemoryClear, disabled: memory === 0, aria: 'Memory clear' },
            { label: 'MR', onClick: handleMemoryRecall, disabled: memory === 0, aria: 'Memory recall' },
            { label: 'M+', onClick: handleMemoryAdd, disabled: currentNumericValue === null, aria: 'Memory add' },
            { label: 'M−', onClick: handleMemorySub, disabled: currentNumericValue === null, aria: 'Memory subtract' },
            {
              label: 'Ans',
              onClick: () => appendToken('Ans'),
              disabled: lastAnswer === 0 && !justEvaluated,
              aria: 'Insert last answer',
            },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.onClick}
              disabled={btn.disabled}
              aria-label={btn.aria}
              className="calc-key h-9 rounded-lg text-xs font-mono font-medium text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark hover:bg-tray-light dark:hover:bg-tray-dark disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Scientific Function Matrix */}
        {mode === 'scientific' && (
          <div
            aria-label="Scientific functions"
            className="grid grid-cols-5 gap-2 pb-1 border-b border-border-light/70 dark:border-border-dark/70"
          >
            <button
              type="button"
              onClick={() => setIsSecond((prev) => !prev)}
              aria-pressed={isSecond}
              className={`calc-key h-10 rounded-lg text-xs sm:text-sm font-medium border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent select-none whitespace-nowrap ${
                isSecond
                  ? 'bg-ink-light text-white border-ink-light dark:bg-ink-dark dark:text-canvas-dark dark:border-ink-dark'
                  : 'bg-tray-light/85 dark:bg-tray-dark/90 text-ink-light dark:text-ink-dark border-border-light/60 dark:border-border-dark/70 hover:bg-[#dfdfd8] dark:hover:bg-[#2c303a]'
              }`}
            >
              2nd
            </button>
            <button
              type="button"
              onClick={() => appendToken(isSecond ? 'asin(' : 'sin(')}
              className={sciKeyClass}
            >
              {isSecond ? 'sin⁻¹' : 'sin'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(isSecond ? 'acos(' : 'cos(')}
              className={sciKeyClass}
            >
              {isSecond ? 'cos⁻¹' : 'cos'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(isSecond ? 'atan(' : 'tan(')}
              className={sciKeyClass}
            >
              {isSecond ? 'tan⁻¹' : 'tan'}
            </button>
            <button type="button" onClick={() => appendToken('π')} className={sciKeyClass}>
              π
            </button>

            <button
              type="button"
              onClick={() => appendToken(isSecond ? 'cbrt(' : 'sqrt(')}
              className={sciKeyClass}
            >
              {isSecond ? '∛x' : '√x'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(isSecond ? '^3' : '^2')}
              className={sciKeyClass}
            >
              {isSecond ? 'x³' : 'x²'}
            </button>
            <button type="button" onClick={() => appendToken('^')} className={sciKeyClass}>
              xʸ
            </button>
            <button
              type="button"
              onClick={() => appendToken(isSecond ? 'exp(' : 'ln(')}
              className={sciKeyClass}
            >
              {isSecond ? 'eˣ' : 'ln'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(isSecond ? '10^' : 'log(')}
              className={sciKeyClass}
            >
              {isSecond ? '10ˣ' : 'log'}
            </button>

            <button type="button" onClick={() => appendToken('(')} className={sciKeyClass}>
              (
            </button>
            <button type="button" onClick={() => appendToken(')')} className={sciKeyClass}>
              )
            </button>
            <button type="button" onClick={() => appendToken('!')} className={sciKeyClass}>
              n!
            </button>
            <button type="button" onClick={() => appendToken('e')} className={sciKeyClass}>
              e
            </button>
            <button
              type="button"
              onClick={() => appendToken(isSecond ? 'abs(' : ' mod ')}
              className={sciKeyClass}
            >
              {isSecond ? '|x|' : 'mod'}
            </button>
          </div>
        )}

        {/* Primary Keypad */}
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          <button type="button" onClick={handleClear} className={fnKeyClass} aria-label="All clear">
            {expression || errorMsg ? 'C' : 'AC'}
          </button>
          <button type="button" onClick={handleToggleSign} className={fnKeyClass} aria-label="Toggle sign">
            ±
          </button>
          <button type="button" onClick={() => appendToken('%')} className={fnKeyClass} aria-label="Percent">
            %
          </button>
          <button type="button" onClick={() => appendToken('÷')} className={opKeyClass} aria-label="Divide">
            ÷
          </button>

          <button type="button" onClick={() => appendToken('7')} className={numKeyClass}>
            7
          </button>
          <button type="button" onClick={() => appendToken('8')} className={numKeyClass}>
            8
          </button>
          <button type="button" onClick={() => appendToken('9')} className={numKeyClass}>
            9
          </button>
          <button type="button" onClick={() => appendToken('×')} className={opKeyClass} aria-label="Multiply">
            ×
          </button>

          <button type="button" onClick={() => appendToken('4')} className={numKeyClass}>
            4
          </button>
          <button type="button" onClick={() => appendToken('5')} className={numKeyClass}>
            5
          </button>
          <button type="button" onClick={() => appendToken('6')} className={numKeyClass}>
            6
          </button>
          <button type="button" onClick={() => appendToken('−')} className={opKeyClass} aria-label="Subtract">
            −
          </button>

          <button type="button" onClick={() => appendToken('1')} className={numKeyClass}>
            1
          </button>
          <button type="button" onClick={() => appendToken('2')} className={numKeyClass}>
            2
          </button>
          <button type="button" onClick={() => appendToken('3')} className={numKeyClass}>
            3
          </button>
          <button type="button" onClick={() => appendToken('+')} className={opKeyClass} aria-label="Add">
            +
          </button>

          <button
            type="button"
            onClick={() => appendToken('0')}
            className={`${numKeyClass} col-span-2`}
          >
            0
          </button>
          <button type="button" onClick={() => appendToken('.')} className={numKeyClass} aria-label="Decimal point">
            .
          </button>
          <button type="button" onClick={handleEvaluate} className={eqKeyClass} aria-label="Equals">
            =
          </button>
        </div>
      </section>

      {/* Side Calculation Tape */}
      <HistoryTape
        entries={history}
        onUseResult={(entry) => {
          setErrorMsg(null);
          setLastAnswer(entry.rawValue);
          setResultLine(entry.result);
          setExpression(formatNumber(entry.rawValue, { plain: true }));
          setLastCompletedExpr(entry.expression);
          setJustEvaluated(true);
        }}
        onEditExpression={(entry) => {
          setErrorMsg(null);
          setExpression(entry.expression);
          setJustEvaluated(false);
        }}
        onDeleteEntry={onDeleteHistory}
        onClearAll={onClearHistory}
        onLoadSample={onLoadSampleHistory}
      />
    </div>
  );
}
