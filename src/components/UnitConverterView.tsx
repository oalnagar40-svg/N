import { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy } from 'lucide-react';
import {
  UNIT_CATEGORIES,
  type UnitCategoryId,
  convertUnit,
  formatConversionValue,
} from '../utils/converters';

export function UnitConverterView() {
  const [categoryId, setCategoryId] = useState<UnitCategoryId>('length');
  const [fromUnit, setFromUnit] = useState<string>('km');
  const [toUnit, setToUnit] = useState<string>('mi');
  const [rawInput, setRawInput] = useState<string>('100');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const category = useMemo(
    () => UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0],
    [categoryId]
  );

  const numericValue = useMemo(() => {
    const parsed = Number(rawInput);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [rawInput]);

  const convertedValue = useMemo(
    () => convertUnit(numericValue, categoryId, fromUnit, toUnit),
    [numericValue, categoryId, fromUnit, toUnit]
  );

  const unitRate = useMemo(
    () => convertUnit(1, categoryId, fromUnit, toUnit),
    [categoryId, fromUnit, toUnit]
  );

  const fromDef = category.units.find((u) => u.id === fromUnit) ?? category.units[0];
  const toDef = category.units.find((u) => u.id === toUnit) ?? category.units[1];

  const handleCategoryChange = (nextId: UnitCategoryId) => {
    const nextCat = UNIT_CATEGORIES.find((c) => c.id === nextId)!;
    setCategoryId(nextId);
    setFromUnit(nextCat.defaultFrom);
    setToUnit(nextCat.defaultTo);
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text.replace(/,/g, '').replace(/−/g, '-'));
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1400);
    } catch {
      // ignore
    }
  };

  const allEquivalents = useMemo(() => {
    return category.units.map((unit) => ({
      unit,
      value: convertUnit(numericValue, categoryId, fromUnit, unit.id),
    }));
  }, [category.units, numericValue, categoryId, fromUnit]);

  return (
    <div className="space-y-6">
      {/* Category Segmented Bar */}
      <div
        role="tablist"
        aria-label="Unit categories"
        className="flex items-center gap-1 p-1 rounded-xl bg-tray-light dark:bg-tray-dark border border-border-light/70 dark:border-border-dark overflow-x-auto no-scrollbar w-fit max-w-full"
      >
        {UNIT_CATEGORIES.map((cat) => {
          const active = cat.id === categoryId;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleCategoryChange(cat.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                active
                  ? 'bg-surface-light dark:bg-surface-dark text-ink-light dark:text-ink-dark shadow-sm'
                  : 'text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        {/* Main Converter Instrument */}
        <section
          aria-label="Unit converter"
          className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-6 sm:p-8 space-y-6"
        >
          {/* From */}
          <div className="space-y-2">
            <label
              htmlFor="converter-from-input"
              className="block text-xs font-medium text-muted-light dark:text-muted-dark"
            >
              From
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="converter-from-input"
                type="number"
                step="any"
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                className="flex-1 min-w-0 rounded-xl bg-canvas-light dark:bg-canvas-dark border border-border-light dark:border-border-dark px-4 py-3.5 text-2xl sm:text-3xl font-mono font-medium tabular-nums text-ink-light dark:text-ink-dark focus-visible:outline-2 focus-visible:outline-accent"
              />
              <select
                aria-label="Source unit"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="sm:w-52 rounded-xl bg-canvas-light dark:bg-canvas-dark border border-border-light dark:border-border-dark px-4 py-3 text-sm font-medium text-ink-light dark:text-ink-dark focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
              >
                {category.units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.label} ({unit.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Swap Control & Formula */}
          <div className="flex items-center justify-between gap-4 py-1">
            <div className="text-xs sm:text-sm font-mono tabular-nums text-muted-light dark:text-muted-dark">
              1 {fromDef.symbol} = {formatConversionValue(unitRate)} {toDef.symbol}
            </div>
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap units"
              className="calc-key inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-tray-light dark:bg-tray-dark border border-border-light/70 dark:border-border-dark text-xs font-medium text-ink-light dark:text-ink-dark hover:bg-[#dfdfd8] dark:hover:bg-[#2c303a] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Swap
            </button>
          </div>

          {/* To */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-light dark:text-muted-dark">
                To
              </span>
              <button
                type="button"
                onClick={() => handleCopy('main', formatConversionValue(convertedValue))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-light dark:text-muted-dark hover:text-accent dark:hover:text-accent-dark transition-colors cursor-pointer"
              >
                {copiedId === 'main' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div
                data-testid="converter-output"
                className="flex-1 min-w-0 rounded-xl bg-canvas-light dark:bg-canvas-dark border border-border-light dark:border-border-dark px-4 py-3.5 text-2xl sm:text-3xl font-mono font-medium tabular-nums text-accent dark:text-accent-dark truncate"
              >
                {formatConversionValue(convertedValue)}
              </div>
              <select
                aria-label="Target unit"
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="sm:w-52 rounded-xl bg-canvas-light dark:bg-canvas-dark border border-border-light dark:border-border-dark px-4 py-3 text-sm font-medium text-ink-light dark:text-ink-dark focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
              >
                {category.units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.label} ({unit.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick presets */}
          <div className="pt-2 border-t border-border-light/70 dark:border-border-dark/70 flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-light dark:text-muted-dark mr-1">
              Quick values
            </span>
            {['1', '10', '25', '100', '1000'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRawInput(preset)}
                className={`px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border transition-colors cursor-pointer ${
                  rawInput === preset
                    ? 'border-accent dark:border-accent-dark text-accent dark:text-accent-dark bg-accent/5 dark:bg-accent-dark/10'
                    : 'border-border-light dark:border-border-dark text-muted-light dark:text-muted-dark hover:text-ink-light dark:hover:text-ink-dark hover:bg-tray-light dark:hover:bg-tray-dark'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </section>

        {/* All Equivalents Reference Table */}
        <aside
          aria-label="All equivalents"
          className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-border-light dark:border-border-dark">
            <h2 className="text-sm font-semibold tracking-tight text-ink-light dark:text-ink-dark">
              All {category.label.toLowerCase()} equivalents
            </h2>
          </div>
          <ul className="divide-y divide-border-light/70 dark:divide-border-dark/70">
            {allEquivalents.map(({ unit, value }) => {
              const isSelected = unit.id === toUnit;
              return (
                <li key={unit.id}>
                  <button
                    type="button"
                    onClick={() => setToUnit(unit.id)}
                    className={`w-full px-5 py-3 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-accent/5 dark:bg-accent-dark/10'
                        : 'hover:bg-canvas-light/70 dark:hover:bg-tray-dark/60'
                    }`}
                  >
                    <span className="text-sm text-ink-light dark:text-ink-dark whitespace-nowrap">
                      {unit.label}
                      <span className="ml-1.5 text-xs font-mono text-muted-light dark:text-muted-dark">
                        {unit.symbol}
                      </span>
                    </span>
                    <span
                      className={`text-sm font-mono tabular-nums truncate ${
                        isSelected
                          ? 'font-semibold text-accent dark:text-accent-dark'
                          : 'font-medium text-ink-light dark:text-ink-dark'
                      }`}
                    >
                      {formatConversionValue(value)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
