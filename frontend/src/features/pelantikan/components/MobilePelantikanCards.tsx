import { useState, type ReactNode } from 'react';
import { ResponsiveDataView } from '../../../components/mobile/ResponsiveDataView';
import type { PelantikanAgendaPerson, PelantikanModality } from '../../../types';

interface MobilePelantikanCardsProps {
  people: PelantikanAgendaPerson[];
  choices: Record<number, { selected: boolean; modality: PelantikanModality | null }>;
  canEditAgenda: boolean;
  isPendamping: (person: PelantikanAgendaPerson) => boolean;
  isSelectablePerson: (person: PelantikanAgendaPerson) => boolean;
  getLookupLabel: (status: string) => string;
  getLookupClass: (status: string) => string;
  onToggleSelect: (personId: number, selected: boolean) => void;
  onToggleModality: (personId: number, modality: PelantikanModality) => void;
  tableContent: ReactNode;
}

export function MobilePelantikanCards({
  people,
  choices,
  canEditAgenda,
  isPendamping,
  isSelectablePerson,
  getLookupLabel,
  getLookupClass,
  onToggleSelect,
  onToggleModality,
  tableContent,
}: MobilePelantikanCardsProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  return (
    <div className="p-3 sm:p-4">
      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${people.length} peserta`}
        cardContent={
          people.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Tidak ada baris yang sesuai dengan filter.
            </p>
          ) : (
            <div className="space-y-2.5">
              {people.map((person) => {
                const choice = choices[person.id] ?? { selected: false, modality: null };
                const pendamping = isPendamping(person);
                const canSelect = isSelectablePerson(person);
                const modality: PelantikanModality = choice.modality ?? 'daring';
                const isLuring = modality === 'luring';
                const nextModality: PelantikanModality = isLuring ? 'daring' : 'luring';

                return (
                  <article
                    key={person.id}
                    className={`mobile-card space-y-2 rounded-2xl border p-3.5 text-xs ${
                      pendamping
                        ? 'border-rose-500/30 bg-rose-950/15 opacity-80'
                        : choice.selected
                          ? 'border-sky-500/45 bg-sky-950/20'
                          : 'border-slate-800 bg-slate-950/65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex min-w-0 flex-1 items-start gap-2.5">
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${person.nama || `baris ${person.row_number}`}`}
                          checked={choice.selected}
                          disabled={!canEditAgenda || !canSelect}
                          onChange={(e) => onToggleSelect(person.id, e.target.checked)}
                          className="mt-0.5 size-4 shrink-0 accent-cyan-500 disabled:opacity-40"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                              #{person.source_no || person.row_number}
                            </span>
                            {person.unit_city && (
                              <span className="truncate text-[11px] text-slate-400">{person.unit_city}</span>
                            )}
                          </div>
                          <p className="mt-1 font-bold leading-snug text-slate-100">
                            {person.source_nama_nip || person.nama || '—'}
                          </p>
                          {(person.nip || person.unit_eselon_ii) && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {person.nip ? <span className="font-mono">{person.nip}</span> : null}
                              {person.nip && person.unit_eselon_ii ? ' · ' : ''}
                              {person.unit_eselon_ii}
                            </p>
                          )}
                        </div>
                      </label>

                      <span
                        className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          pendamping
                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                            : getLookupClass(person.lookup_status)
                        }`}
                      >
                        {pendamping
                          ? 'Pendamping'
                          : person.lookup_status === 'matched' && !person.unit_eselon_ii.trim()
                            ? 'Unit kosong'
                            : getLookupLabel(person.lookup_status)}
                      </span>
                    </div>

                    <div className="mobile-subcard space-y-1 rounded-xl border border-slate-800/80 bg-slate-900/60 p-2.5 text-[11px] text-slate-300">
                      <p>
                        <span className="text-slate-500">Saat ini: </span>
                        {person.source_jabatan_saat_ini || '—'}
                      </p>
                      <p>
                        <span className="text-slate-500">Usulan: </span>
                        <span className="text-slate-100">{person.source_usul_jabatan_baru || '—'}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-slate-400">
                        {person.source_sheet ? `${person.source_sheet} · B${person.source_row_number ?? person.row_number}` : ''}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isLuring}
                        disabled={!canEditAgenda || !choice.selected || !canSelect}
                        onClick={() => onToggleModality(person.id, nextModality)}
                        className={`min-h-[36px] rounded-xl border px-3 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          isLuring
                            ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                            : 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                        }`}
                      >
                        Moda: {isLuring ? 'Luring' : 'Daring'} ⇄
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        }
        tableContent={tableContent}
      />
    </div>
  );
}
