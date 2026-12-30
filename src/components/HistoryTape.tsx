import { useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import type { HistoryEntry } from '../utils/storage';

interface HistoryTapeProps {
  entries: HistoryEntry[];
  onUseResult: (entry: HistoryEntry) => void;
  onEditExpression: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onLoadSample: () => void;
}

function formatTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(timestamp);
  } catch {
    return '';
  }
}

export function HistoryTape({
  entries,
  onUseResult,
  onEditExpression,
  onDeleteEntry,
  onClearAll,
  onLoadSample,
}: HistoryTapeProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (entry: HistoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.result.replace(/,/g, '').replace(/−/g, '-'));
      setCopiedId(entry.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1400);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <aside
      aria-label="Calculation history"
      className="flex flex-col rounded-2xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark overflow-hidden min-h-[360px] lg:min-h-0"
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-border-light dark:border-border-dark">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-ink-light dark:text-ink-dark">
            History
          </h2>
          {entries.length > 0 && (
            <span className="text-xs font-mono tabular-nums text-muted-light dark:text-muted-dark">
              {entries.length}
            </span>
          )}
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-muted-light dark:text-muted-dark hover:text-accent dark:hover:text-accent-dark transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded px-1.5 py-1"
          >
            Clear
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8 py-12">
          <p className="text-sm font-medium text-ink-light dark:text-ink-dark">
            Your tape is empty
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-light dark:text-muted-dark max-w-[230px]">
            Completed calculations save automatically here so you can recall or reuse any result.
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="mt-5 px-4 py-2 text-xs font-medium rounded-lg border border-border-light dark:border-border-dark text-ink-light dark:text-ink-dark hover:bg-tray-light dark:hover:bg-tray-dark transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Try example
          </button>
        </div>
      ) : (
        <ul className="flex-1 overflow-y-auto divide-y divide-border-light/70 dark:divide-border-dark/70 max-h-[520px] lg:max-h-[580px]">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="group px-5 py-3.5 hover:bg-canvas-light/70 dark:hover:bg-tray-dark/60 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 text-right">
                  <button
                    type="button"
                    onClick={() => onEditExpression(entry)}
                    title="Edit expression"
                    className="w-full text-right text-xs font-mono tabular-nums text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded"
                  >
                    {entry.expression}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseResult(entry)}
                    title="Insert result"
                    className="mt-0.5 w-full text-right text-xl font-mono font-medium tabular-nums text-ink-light dark:text-ink-dark hover:text-accent dark:hover:text-accent-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded"
                  >
                    = {entry.result}
                  </button>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-light dark:text-muted-dark">
                <span className="font-mono tabular-nums text-[11px]">
                  {formatTime(entry.timestamp)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(entry)}
                    aria-label={`Copy result ${entry.result}`}
                    className="p-1.5 rounded-md hover:bg-tray-light dark:hover:bg-tray-dark hover:text-ink-light dark:hover:text-ink-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                  >
                    {copiedId === entry.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`Delete calculation ${entry.expression}`}
                    className="p-1.5 rounded-md hover:bg-tray-light dark:hover:bg-tray-dark hover:text-accent dark:hover:text-accent-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
