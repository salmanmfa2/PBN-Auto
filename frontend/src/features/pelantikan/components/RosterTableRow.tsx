import type { PelantikanAgendaPerson, PelantikanModality } from '../../../types';
import type { ChoiceEntry } from '../types';
import {
  isPendamping,
  isSelectablePerson,
  lookupClass,
  lookupLabel,
} from '../utils/pelantikanHelpers';

interface RosterTableRowProps {
  person: PelantikanAgendaPerson;
  choice: ChoiceEntry;
  isLiteView: boolean;
  canEditAgenda: boolean;
  onChangeChoice: (
    personId: number,
    selected: boolean,
    modality?: PelantikanModality | null,
  ) => void;
}

export function RosterTableRow({
  person,
  choice,
  isLiteView,
  canEditAgenda,
  onChangeChoice,
}: RosterTableRowProps) {
  const pendamping = isPendamping(person);
  const canSelect = isSelectablePerson(person);
  const modality = choice.modality ?? 'daring';
  const isLuring = modality === 'luring';
  const modalityLabel = isLuring ? 'Luring' : 'Daring';
  const nextModality: PelantikanModality = isLuring ? 'daring' : 'luring';
  const nextModalityLabel = isLuring ? 'Daring' : 'Luring';

  return (
    <tr
      className={`align-top transition-colors ${
        pendamping
          ? 'bg-rose-950/10 opacity-75'
          : choice.selected
            ? 'bg-sky-950/15 hover:bg-slate-800/45'
            : 'hover:bg-slate-800/45'
      }`}
    >
      <td className="px-4 py-3">
        <input
          type="checkbox"
          aria-label={`Pilih ${person.nama || `baris ${person.row_number}`}`}
          checked={choice.selected}
          disabled={!canEditAgenda || !canSelect}
          onChange={(event) => onChangeChoice(person.id, event.target.checked)}
          className="mt-1 size-4 accent-cyan-500 disabled:opacity-40"
        />
      </td>
      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-300">
        {person.source_no || '—'}
      </td>
      {!isLiteView && (
        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-300">
          {person.source_sheet
            ? `${person.source_sheet} · baris ${person.source_row_number ?? person.row_number}`
            : '—'}
        </td>
      )}
      <td className="max-w-72 whitespace-normal px-4 py-3 font-medium text-slate-100">
        {person.source_nama_nip || '—'}
      </td>
      <td className="max-w-72 whitespace-normal px-4 py-3 text-slate-300">
        {person.source_jabatan_saat_ini || '—'}
      </td>
      <td className="max-w-72 whitespace-normal px-4 py-3 text-slate-300">
        {person.source_usul_jabatan_baru || '—'}
      </td>
      {!isLiteView && (
        <>
          <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-300">
            {person.nip || '—'}
          </td>
          <td className="max-w-64 whitespace-normal px-4 py-3 font-medium text-slate-100">
            {person.nama || '—'}
          </td>
          <td className="max-w-72 whitespace-normal px-4 py-3 text-slate-300">
            {person.jabatan || '—'}
          </td>
          <td className="max-w-72 whitespace-normal px-4 py-3 text-slate-300">
            {person.unit_eselon_ii || '—'}
          </td>
        </>
      )}
      <td className="whitespace-nowrap px-4 py-3 text-slate-300">
        {person.unit_city || '—'}
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
            pendamping
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              : lookupClass(person.lookup_status)
          }`}
        >
          {pendamping
            ? 'Pendamping — dikecualikan'
            : person.lookup_status === 'matched' && !person.unit_eselon_ii.trim()
              ? 'Unit Eselon II kosong'
              : lookupLabel(person.lookup_status)}
        </span>
      </td>
      <td className="px-4 py-3">
        <button
          type="button"
          role="switch"
          aria-checked={isLuring}
          aria-label={`Modus pelantikan ${person.nama || `baris ${person.row_number}`}: ${modalityLabel}. Klik untuk mengubah ke ${nextModalityLabel}.`}
          title={`Ubah ke ${nextModalityLabel}`}
          disabled={!canEditAgenda || !choice.selected || !canSelect}
          onClick={() => onChangeChoice(person.id, true, nextModality)}
          className="disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="inline-flex items-center gap-2 rounded-lg px-1 py-1 text-sm">
            <span
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition ${
                isLuring
                  ? 'border-amber-400 bg-amber-500/40'
                  : 'border-brand-400 bg-brand-500/40'
              }`}
            >
              <span
                className={`absolute left-0.5 size-4 rounded-full bg-white shadow transition-transform ${
                  isLuring ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </span>
            <span className={`font-semibold ${isLuring ? 'text-amber-200' : 'text-brand-200'}`}>
              {modalityLabel}
            </span>
          </span>
        </button>
      </td>
    </tr>
  );
}
