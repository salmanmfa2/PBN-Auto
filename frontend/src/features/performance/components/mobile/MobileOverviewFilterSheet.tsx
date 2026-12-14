import { useState } from 'react';
import { BottomSheet } from '../../../../components/mobile/BottomSheet';

interface MobileOverviewFilterSheetProps {
  unitEselonIIOptions: string[];
  unitEselonIIIOptions: string[];
  unitEselonIVOptions: string[];
  eselonOptions: string[];
  selectedUnit: string[];
  selectedEselonIII: string[];
  selectedEselonIV: string[];
  selectedEselon: string[];
  onChangeUnit: (next: string[]) => void;
  onChangeEselonIII: (next: string[]) => void;
  onChangeEselonIV: (next: string[]) => void;
  onChangeEselon: (next: string[]) => void;
}

function FilterGroup({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(selected.length > 0);
  const allOptions = [...new Set([...options, ...selected])].sort((a, b) => a.localeCompare(b));
  const filtered = search.trim()
    ? allOptions.filter((opt) => opt.toLowerCase().includes(search.trim().toLowerCase()))
    : allOptions;

  return (
    <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-950/60 p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[36px] w-full items-center justify-between gap-2 text-left text-xs font-bold text-slate-200"
      >
        <span>{title}</span>
        <span className="text-[11px] font-normal text-sky-300">
          {selected.length > 0 ? `${selected.length} dipilih` : 'Semua'} {open ? '▴' : '▾'}
        </span>
      </button>

      {open && (
        <div className="mt-2.5 space-y-2 border-t border-slate-800/80 pt-2.5">
          {allOptions.length > 6 && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Cari ${title}…`}
              className="input w-full py-1.5 text-xs"
            />
          )}
          <div className="max-h-44 space-y-1 overflow-y-auto">
            {filtered.map((opt) => {
              const checked = selected.includes(opt);
              return (
                <label key={opt} className="flex min-h-[36px] items-center gap-2.5 px-1 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      onChange(e.target.checked ? [...selected, opt] : selected.filter((v) => v !== opt))
                    }
                    className="h-4 w-4 accent-sky-500"
                  />
                  <span className="min-w-0 flex-1 break-words">{opt}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function MobileOverviewFilterSheet(props: MobileOverviewFilterSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const activeCount =
    props.selectedUnit.length +
    props.selectedEselonIII.length +
    props.selectedEselonIV.length +
    props.selectedEselon.length;

  const resetAll = () => {
    props.onChangeUnit([]);
    props.onChangeEselonIII([]);
    props.onChangeEselonIV([]);
    props.onChangeEselon([]);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="mobile-pill inline-flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2 text-xs font-semibold text-slate-200"
      >
        <span>Filter Overview {activeCount > 0 ? `(${activeCount} aktif)` : ''}</span>
        <span className="text-sky-300">Atur ▾</span>
      </button>

      <BottomSheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Filter Overview Kinerja"
        subtitle={activeCount > 0 ? `${activeCount} filter dipilih` : 'Menampilkan seluruh unit & eselon'}
        footer={(
          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={resetAll}
                className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 text-xs font-semibold text-rose-200"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="btn-primary min-h-[44px] flex-1 justify-center rounded-xl text-xs font-semibold"
            >
              Terapkan
            </button>
          </div>
        )}
      >
        <div className="space-y-3">
          <FilterGroup title="Unit Eselon II" options={props.unitEselonIIOptions} selected={props.selectedUnit} onChange={props.onChangeUnit} />
          <FilterGroup title="Unit Eselon III" options={props.unitEselonIIIOptions} selected={props.selectedEselonIII} onChange={props.onChangeEselonIII} />
          <FilterGroup title="Unit Eselon IV" options={props.unitEselonIVOptions} selected={props.selectedEselonIV} onChange={props.onChangeEselonIV} />
          <FilterGroup title="Eselon" options={props.eselonOptions} selected={props.selectedEselon} onChange={props.onChangeEselon} />
        </div>
      </BottomSheet>
    </>
  );
}
