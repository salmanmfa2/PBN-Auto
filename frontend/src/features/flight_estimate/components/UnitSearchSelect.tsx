import { useEffect, useMemo, useRef, useState } from 'react';
import { FullScreenSheet } from '../../../components/mobile/FullScreenSheet';
import { useViewport } from '../../../hooks/useViewport';
import type { FlightEstimateUnitItem } from '../types';

interface UnitSearchSelectProps {
  id: string;
  label: string;
  units: FlightEstimateUnitItem[];
  value: string;
  onChange: (unitKey: string) => void;
  disabled?: boolean;
  excludeKey?: string;
}

export function UnitSearchSelect({
  id,
  label,
  units,
  value,
  onChange,
  disabled = false,
  excludeKey,
}: UnitSearchSelectProps) {
  const { isMobile } = useViewport();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedUnit = useMemo(
    () => units.find((u) => u.unit_key === value) ?? null,
    [units, value],
  );

  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return units
      .filter((u) => u.unit_key !== excludeKey)
      .filter((u) => {
        if (!q) return true;
        return (
          u.unit_name.toLowerCase().includes(q)
          || (u.provinsi ?? '').toLowerCase().includes(q)
          || (u.region ?? '').toLowerCase().includes(q)
          || u.nearest_airport_iata.toLowerCase().includes(q)
          || (u.kode_unit ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [units, excludeKey, query]);

  return (
    <div ref={containerRef} className="relative min-w-0">
      <label htmlFor={id} className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </label>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((prev) => !prev)}
        className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2.5 text-left text-xs text-slate-100 transition hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:opacity-50"
      >
        {selectedUnit ? (
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-100">{selectedUnit.unit_name}</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {selectedUnit.provinsi ?? selectedUnit.region ?? 'Indonesia'} · Bandara terdekat{' '}
              <span className="font-mono font-semibold text-sky-300">
                {selectedUnit.nearest_airport_iata}
              </span>
            </p>
          </div>
        ) : (
          <span className="text-slate-400">Pilih unit kerja…</span>
        )}
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-4 shrink-0 text-slate-400">
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen && isMobile && (
        <FullScreenSheet
          isOpen={true}
          onClose={() => setIsOpen(false)}
          title={label}
          subtitle="Cari nama unit, provinsi, atau kode bandara"
        >
          <div className="space-y-3">
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama unit, provinsi, atau IATA…"
              aria-label={`Cari ${label}`}
              className="input w-full py-2.5 text-sm"
            />
            <ul role="listbox" aria-label={label} className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/70">
              {filteredUnits.length === 0 ? (
                <li className="px-4 py-6 text-center text-xs text-slate-400">
                  Unit tidak ditemukan.
                </li>
              ) : (
                filteredUnits.map((unit) => {
                  const isSelected = unit.unit_key === value;
                  return (
                    <li key={unit.unit_key}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(unit.unit_key);
                          setIsOpen(false);
                          setQuery('');
                        }}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition ${
                          isSelected
                            ? 'bg-sky-500/20 text-sky-200'
                            : 'text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{unit.unit_name}</p>
                          <p className="text-[11px] text-slate-400">
                            {unit.provinsi ?? '—'} · {unit.region ?? '—'}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                          {unit.nearest_airport_iata}
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </FullScreenSheet>
      )}

      {isOpen && !isMobile && (
        <div className="ih-panel absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
          <div className="border-b border-slate-800 p-2">
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama unit, provinsi, atau IATA…"
              aria-label={`Cari ${label}`}
              className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <ul role="listbox" aria-label={label} className="max-h-64 overflow-y-auto py-1">
            {filteredUnits.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-slate-400">
                Unit tidak ditemukan.
              </li>
            ) : (
              filteredUnits.map((unit) => {
                const isSelected = unit.unit_key === value;
                return (
                  <li key={unit.unit_key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(unit.unit_key);
                        setIsOpen(false);
                        setQuery('');
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                        isSelected
                          ? 'bg-sky-500/20 text-sky-200'
                          : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{unit.unit_name}</p>
                        <p className="truncate text-[11px] text-slate-400">
                          {unit.provinsi ?? '—'} · {unit.region ?? '—'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                        {unit.nearest_airport_iata}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
