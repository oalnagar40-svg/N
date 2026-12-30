import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { AngleMode } from './utils/calcEngine';
import {
  type HistoryEntry,
  loadAngleMode,
  loadHistory,
  loadMemory,
  loadTheme,
  saveAngleMode,
  saveHistory,
  saveMemory,
  saveTheme,
} from './utils/storage';
import { CalculatorPanel } from './components/CalculatorPanel';
import { UnitConverterView } from './components/UnitConverterView';
import { FinanceView } from './components/FinanceView';

type AppMode = 'standard' | 'scientific' | 'converter' | 'finance';

const MODES: { id: AppMode; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'scientific', label: 'Scientific' },
  { id: 'converter', label: 'Unit Converter' },
  { id: 'finance', label: 'Finance' },
];

const SAMPLE_HISTORY: HistoryEntry[] = [
  {
    id: 'sample-1',
    expression: 'sin(30)',
    result: '0.5',
    rawValue: 0.5,
    timestamp: Date.now() - 1000 * 60 * 2,
  },
  {
    id: 'sample-2',
    expression: '(125 × 8) + 45',
    result: '1,045',
    rawValue: 1045,
    timestamp: Date.now() - 1000 * 60 * 6,
  },
  {
    id: 'sample-3',
    expression: '2,400 × 15%',
    result: '360',
    rawValue: 360,
    timestamp: Date.now() - 1000 * 60 * 14,
  },
];

export default function App() {
  const [mode, setMode] = useState<AppMode>('standard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [angleMode, setAngleMode] = useState<AngleMode>(() => loadAngleMode());
  const [memory, setMemory] = useState<number>(() => loadMemory());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveAngleMode(angleMode);
  }, [angleMode]);

  useEffect(() => {
    saveMemory(memory);
  }, [memory]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const handleAddHistory = (entry: HistoryEntry) => {
    setHistory((prev) => [entry, ...prev].slice(0, 60));
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleLoadSampleHistory = () => {
    const now = Date.now();
    setHistory(
      SAMPLE_HISTORY.map((entry, idx) => ({
        ...entry,
        id: `sample-${now}-${idx}`,
        timestamp: now - idx * 1000 * 60 * 3,
      }))
    );
  };

  const modeHeading: Record<AppMode, { title: string; subtitle: string }> = {
    standard: {
      title: 'Standard Calculator',
      subtitle: 'Fast everyday arithmetic with keyboard entry and a persistent tape.',
    },
    scientific: {
      title: 'Scientific Calculator',
      subtitle: 'Trigonometry, logarithms, exponents, factorials, and degree or radian angles.',
    },
    converter: {
      title: 'Unit Converter',
      subtitle: 'Instant conversions across length, weight, temperature, speed, area, data, and time.',
    },
    finance: {
      title: 'Finance Calculator',
      subtitle: 'Model loan payments, amortization schedules, and compound interest growth.',
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas-light dark:bg-canvas-dark text-ink-light dark:text-ink-dark transition-colors duration-150">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-border-light dark:border-border-dark bg-canvas-light/95 dark:bg-canvas-dark/95">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setMode('standard')}
            className="text-xl font-bold tracking-tight text-ink-light dark:text-ink-dark whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded"
          >
            Kalkyl
          </button>

          {/* Zone 2: Clean single-line mode links */}
          <nav
            aria-label="Calculator modes"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded ${
                    active
                      ? 'text-ink-light dark:text-ink-dark'
                      : 'text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent dark:bg-accent-dark"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary control */}
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark text-ink-light dark:text-ink-dark hover:bg-tray-light dark:hover:bg-tray-dark transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5" />
                Dark
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" />
                Light
              </>
            )}
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Calculator modes mobile"
          className="md:hidden border-t border-border-light/70 dark:border-border-dark/70 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center px-4 gap-5 min-w-max">
            {MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-ink-light dark:text-ink-dark'
                      : 'text-muted-light dark:text-muted-dark'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent dark:bg-accent-dark"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-light dark:text-ink-dark text-balance">
            {modeHeading[mode].title}
          </h1>
          <p className="mt-1 text-sm text-muted-light dark:text-muted-dark">
            {modeHeading[mode].subtitle}
          </p>
        </div>

        {(mode === 'standard' || mode === 'scientific') && (
          <CalculatorPanel
            mode={mode}
            angleMode={angleMode}
            onToggleAngleMode={() => setAngleMode((prev) => (prev === 'DEG' ? 'RAD' : 'DEG'))}
            memory={memory}
            onUpdateMemory={setMemory}
            history={history}
            onAddHistory={handleAddHistory}
            onDeleteHistory={handleDeleteHistory}
            onClearHistory={handleClearHistory}
            onLoadSampleHistory={handleLoadSampleHistory}
          />
        )}

        {mode === 'converter' && <UnitConverterView />}

        {mode === 'finance' && <FinanceView />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-border-light/70 dark:border-border-dark/70 mt-auto">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted-light dark:text-muted-dark">
          <span>Kalkyl</span>
          <span className="font-mono">
            {(mode === 'standard' || mode === 'scientific')
              ? 'Type digits directly · Enter to evaluate · Backspace to undo · Esc to clear'
              : 'All calculations run locally in your browser'}
          </span>
        </div>
      </footer>
    </div>
  );
}
