interface OverviewMultiSelectProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  compact?: boolean;
}

export function OverviewMultiSelect({
  label,
  options,
  selected,
  onChange,
  compact = false,
}: OverviewMultiSelectProps) {
  const visibleOptions = [...new Set([...options, ...selected])]
    .sort((left, right) => left.localeCompare(right));
  const allSelected = visibleOptions.length > 0
    && visibleOptions.every((option) => selected.includes(option));
  const summary = selected.length === 0 || allSelected
    ? `Semua ${label}`
    : `${selected.length} dipilih`;

  const toggleOption = (option: string, checked: boolean) => {
    onChange(
      checked
        ? [...new Set([...selected, option])]
        : selected.filter((item) => item !== option),
    );
  };

  const dropdownContent = (
    <>
      <div className="sticky top-0 z-10 mb-1 flex justify-between gap-2 border-b border-slate-700 bg-slate-900 pb-2">
        <button
          type="button"
          onClick={() => onChange(visibleOptions)}
          className="rounded px-2 py-1 text-[11px] font-semibold normal-case text-sky-300 hover:bg-slate-800"
        >
          Pilih semua
        </button>
        <button
          type="button"
          onClick={() => onChange([])}
          disabled={selected.length === 0}
          className="rounded px-2 py-1 text-[11px] font-semibold normal-case text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Hapus filter
        </button>
      </div>
      {visibleOptions.length ? (
        visibleOptions.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 text-xs font-medium normal-case text-slate-200 hover:bg-slate-800/80"
          >
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={(event) => toggleOption(option, event.target.checked)}
              className="mt-0.5 shrink-0 accent-sky-400"
            />
            <span className="break-words">{option}</span>
          </label>
        ))
      ) : (
        <p className="px-2 py-3 text-xs font-normal normal-case text-slate-500">
          Tidak ada opsi tersedia.
        </p>
      )}
    </>
  );

  const chevronIcon = (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="size-4 shrink-0 text-slate-400 transition group-open:rotate-180"
    >
      <path fillRule="evenodd" d="M5.22 7.47a.75.75 0 0 1 1.06 0L10 11.19l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.53a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
    </svg>
  );

  if (compact) {
    return (
      <details className="group relative">
        <summary
          aria-label={`Filter ${label} untuk analisis unit: ${summary}`}
          className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 text-xs font-semibold text-slate-200 transition hover:border-slate-500 [&::-webkit-details-marker]:hidden"
        >
          <span className="text-[11px] uppercase tracking-wider text-slate-400">{label}</span>
          <span className="max-w-36 truncate">{summary}</span>
          {chevronIcon}
        </summary>
        <div className="absolute right-0 z-40 mt-1 max-h-80 w-64 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl">
          {dropdownContent}
        </div>
      </details>
    );
  }

  return (
    <div className="min-w-60 text-xs font-semibold uppercase tracking-wider text-slate-400">
      <span>{label}</span>
      <details className="group relative mt-1.5">
        <summary
          aria-label={`Filter ${label}: ${summary}`}
          className="input flex cursor-pointer list-none items-center justify-between gap-2 normal-case [&::-webkit-details-marker]:hidden"
        >
          <span className="truncate">{summary}</span>
          {chevronIcon}
        </summary>
        <div className="absolute left-0 z-40 mt-1 max-h-80 w-full min-w-72 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl">
          {dropdownContent}
        </div>
      </details>
    </div>
  );
}
