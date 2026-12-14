import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import type { PelantikanAgendaPerson, PelantikanModality } from '../../../types';
import type {
  ChoiceState,
  MatchingFilter,
  ModalityFilter,
  RosterColumnKey,
  RosterColumnWidths,
} from '../types';
import { ColumnResizeHandle } from './ColumnResizeHandle';
import { RosterTableRow } from './RosterTableRow';

interface RosterTableProps {
  people: PelantikanAgendaPerson[];
  choices: ChoiceState;
  isLiteView: boolean;
  canEditAgenda: boolean;
  matchingFilter: MatchingFilter;
  modalityFilter: ModalityFilter;
  visibleRosterColumnKeys: RosterColumnKey[];
  visibleRosterColumnWidths: RosterColumnWidths;
  visibleRosterTableWidth: number;
  setRosterTableElement: (element: HTMLDivElement | null) => void;
  onMatchingFilterChange: (value: MatchingFilter) => void;
  onModalityFilterChange: (value: ModalityFilter) => void;
  onStartResize: (column: RosterColumnKey, event: ReactPointerEvent<HTMLDivElement>) => void;
  onMoveResize: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onFinishResize: () => void;
  onKeyDownResize: (column: RosterColumnKey, event: ReactKeyboardEvent<HTMLDivElement>) => void;
  onChangeChoice: (
    personId: number,
    selected: boolean,
    modality?: PelantikanModality | null,
  ) => void;
}

export function RosterTable({
  people,
  choices,
  isLiteView,
  canEditAgenda,
  matchingFilter,
  modalityFilter,
  visibleRosterColumnKeys,
  visibleRosterColumnWidths,
  visibleRosterTableWidth,
  setRosterTableElement,
  onMatchingFilterChange,
  onModalityFilterChange,
  onStartResize,
  onMoveResize,
  onFinishResize,
  onKeyDownResize,
  onChangeChoice,
}: RosterTableProps) {
  const renderResizeHandle = (column: RosterColumnKey, label: string) => (
    <ColumnResizeHandle
      column={column}
      label={label}
      currentWidth={visibleRosterColumnWidths[column]}
      onStartResize={onStartResize}
      onMoveResize={onMoveResize}
      onFinishResize={onFinishResize}
      onKeyDownResize={onKeyDownResize}
    />
  );

  const headClass = 'pel-table-head sticky top-0 z-20 bg-slate-950 px-4 py-3.5';

  return (
    <div ref={setRosterTableElement} className="max-h-[70vh] overflow-auto">
      <table
        className="table-fixed border-collapse text-left text-sm"
        style={{ width: `${visibleRosterTableWidth}px` }}
      >
        <colgroup>
          {visibleRosterColumnKeys.map((key) => (
            <col key={key} style={{ width: `${visibleRosterColumnWidths[key]}px` }} />
          ))}
        </colgroup>
        <thead className="pel-table-head bg-slate-950 text-[11px] uppercase tracking-wider text-slate-300">
          <tr>
            <th className={headClass}>Pilih{renderResizeHandle('select', 'Pilih')}</th>
            <th className={headClass}>No{renderResizeHandle('number', 'No')}</th>
            {!isLiteView && (
              <th className={headClass}>Sheet sumber{renderResizeHandle('source', 'Sheet sumber')}</th>
            )}
            <th className={headClass}>Nama/NIP{renderResizeHandle('sourceName', 'Nama/NIP')}</th>
            <th className={headClass}>
              Jabatan Saat ini/Grade{renderResizeHandle('sourcePosition', 'Jabatan Saat ini/Grade')}
            </th>
            <th className={headClass}>
              Usul Jabatan Baru/Grade{renderResizeHandle('proposedPosition', 'Usul Jabatan Baru/Grade')}
            </th>
            {!isLiteView && (
              <>
                <th className={headClass}>NIP database{renderResizeHandle('nip', 'NIP database')}</th>
                <th className={headClass}>Nama database{renderResizeHandle('name', 'Nama database')}</th>
                <th className={headClass}>
                  Jabatan database{renderResizeHandle('databasePosition', 'Jabatan database')}
                </th>
                <th className={headClass}>Unit Eselon II{renderResizeHandle('unit', 'Unit Eselon II')}</th>
              </>
            )}
            <th className={headClass}>Kota{renderResizeHandle('city', 'Kota')}</th>
            <th className={headClass}>
              Pencocokan
              <select
                aria-label="Filter pencocokan"
                value={matchingFilter}
                onChange={(event) => onMatchingFilterChange(event.target.value as MatchingFilter)}
                className="input mt-2 block w-36 px-2 py-1 text-[11px] font-normal normal-case tracking-normal"
              >
                <option value="all">Semua</option>
                <option value="matched">Cocok</option>
                <option value="duplicate">NIP duplikat</option>
                <option value="not_found">Tidak ditemukan</option>
                <option value="missing_nip">NIP kosong</option>
                <option value="pendamping">Pendamping</option>
              </select>
              {renderResizeHandle('matching', 'Pencocokan')}
            </th>
            <th className={headClass}>
              Pelantikan
              <select
                aria-label="Filter pelantikan"
                value={modalityFilter}
                onChange={(event) => onModalityFilterChange(event.target.value as ModalityFilter)}
                className="input mt-2 block w-36 px-2 py-1 text-[11px] font-normal normal-case tracking-normal"
              >
                <option value="all">Semua</option>
                <option value="unselected">Belum dipilih</option>
                <option value="daring">Daring</option>
                <option value="luring">Luring</option>
              </select>
              {renderResizeHandle('modality', 'Pelantikan')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {people.length === 0 ? (
            <tr>
              <td colSpan={visibleRosterColumnKeys.length} className="px-4 py-8 text-center text-slate-400">
                Tidak ada baris yang sesuai dengan filter.
              </td>
            </tr>
          ) : (
            people.map((person) => (
              <RosterTableRow
                key={person.id}
                person={person}
                choice={choices[person.id] ?? { selected: false, modality: null }}
                isLiteView={isLiteView}
                canEditAgenda={canEditAgenda}
                onChangeChoice={onChangeChoice}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
