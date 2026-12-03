import { useMemo, useState } from 'react';

export interface NumericRange {
  min: number;
  max: number;
}

interface RangeFilterProps {
  title: string;
  unitLabel: string;
  value: NumericRange;
  bounds: NumericRange;
  onChange: (range: NumericRange) => void;
  disabled: boolean;
}

export function RangeFilter({
  title,
  unitLabel,
  value,
  bounds,
  onChange,
  disabled,
}: RangeFilterProps) {
  const isModified = value.min !== bounds.min || value.max !== bounds.max;
  const isLocked = disabled || bounds.min === bounds.max;

  const updateMin = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    const clamped = Math.max(bounds.min, Math.min(raw, value.max));
    onChange({ min: clamped, max: value.max });
  };

  const updateMax = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    const clamped = Math.min(bounds.max, Math.max(raw, value.min));
    onChange({ min: value.min, max: clamped });
  };

  return (
    <section className="ih-subpanel rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">{title}</h3>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sky-300">
            {value.min}–{value.max} {unitLabel}
          </span>
          {isModified && !disabled && (
            <button
              type="button"
              onClick={() => onChange({ min: bounds.min, max: bounds.max })}
              className="text-[11px] font-medium text-slate-400 hover:text-slate-200"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <label className="block text-[11px] text-slate-400">
          Min
          <input
            type="number"
            min={bounds.min}
            max={value.max}
            value={value.min}
            disabled={isLocked}
            onChange={(event) => updateMin(Number(event.target.value))}
            className="input mt-1 py-1 font-mono text-xs tabular-nums"
            aria-label={`${title} minimum input`}
          />
        </label>
        <label className="block text-[11px] text-slate-400">
          Max
          <input
            type="number"
            min={value.min}
            max={bounds.max}
            value={value.max}
            disabled={isLocked}
            onChange={(event) => updateMax(Number(event.target.value))}
            className="input mt-1 py-1 font-mono text-xs tabular-nums"
            aria-label={`${title} maximum input`}
          />
        </label>
      </div>

      <div className="space-y-2">
        <label className="block text-[11px] text-slate-500">
          Batas bawah: {value.min}
          <input
            type="range"
            min={bounds.min}
            max={bounds.max}
            value={value.min}
            disabled={isLocked}
            onChange={(event) => updateMin(Number(event.target.value))}
            className="mt-1 block w-full accent-sky-400 disabled:opacity-40"
            aria-label={`${title} minimum`}
          />
        </label>
        <label className="block text-[11px] text-slate-500">
          Batas atas: {value.max}
          <input
            type="range"
            min={bounds.min}
            max={bounds.max}
            value={value.max}
            disabled={isLocked}
            onChange={(event) => updateMax(Number(event.target.value))}
            className="mt-1 block w-full accent-sky-400 disabled:opacity-40"
            aria-label={`${title} maximum`}
          />
        </label>
      </div>
    </section>
  );
}

interface CheckboxFilterProps {
  title: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  disabled: boolean;
  defaultOpen?: boolean;
}

export function CheckboxFilter({
  title,
  options,
  selected,
  onChange,
  disabled,
  defaultOpen = true,
}: CheckboxFilterProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return options;
    return options.filter((option) => option.toLowerCase().includes(query));
  }, [options, searchQuery]);

  const toggle = (option: string, checked: boolean) => {
    const next = checked
      ? [...selected, option]
      : selected.filter((item) => item !== option);
    onChange(next.length === options.length ? [] : next);
  };

  return (
    <section className="ih-subpanel rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          className="flex flex-1 items-center justify-between text-left"
        >
          <span className="flex items-center gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">{title}</h3>
            {selected.length > 0 && (
              <span className="rounded-full bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                {selected.length}
              </span>
            )}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      {isOpen && (
        <div className="mt-2.5 space-y-2">
          {options.length > 6 && (
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={`Cari ${title.toLowerCase()}…`}
              className="input py-1 text-xs"
              aria-label={`Cari opsi ${title}`}
            />
          )}

          <div className="max-h-44 space-y-1 overflow-y-auto pr-0.5">
            {!searchQuery.trim() && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800/70">
                <input
                  disabled={disabled}
                  type="checkbox"
                  checked={selected.length === 0}
                  onChange={() => onChange([])}
                  className="accent-sky-400"
                />
                <span>Semua ({options.length})</span>
              </label>
            )}

            {filteredOptions.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-slate-800/70"
              >
                <input
                  disabled={disabled}
                  type="checkbox"
                  checked={selected.includes(option)}
                  onChange={(event) => toggle(option, event.target.checked)}
                  className="mt-0.5 accent-sky-400"
                />
                <span className="break-words leading-4">{option}</span>
              </label>
            ))}

            {filteredOptions.length === 0 && (
              <p className="px-2 py-1.5 text-xs text-slate-500">Tidak ada nilai yang cocok.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
