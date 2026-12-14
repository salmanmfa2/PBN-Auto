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
import {
  isPendamping,
  isSelectablePerson,
  lookupClass,
  lookupLabel,
} from '../utils/pelantikanHelpers';
import { MobilePelantikanCards } from './MobilePelantikanCards';
import { RosterTable } from './RosterTable';
import { RosterToolbar } from './RosterToolbar';

interface RosterSectionProps {
  isMobile: boolean;
  totalPeopleCount: number;
  visiblePeople: PelantikanAgendaPerson[];
  choices: ChoiceState;
  selectedCount: number;
  matchedCount: number;
  duplicateCount: number;
  unmatchedCount: number;
  choicesDirty: boolean;
  isLiteView: boolean;
  canEditAgenda: boolean;
  selectableCount: number;
  selectedSelectableCount: number;
  isSaving: boolean;
  isExportingMonitoring: boolean;
  matchingFilter: MatchingFilter;
  modalityFilter: ModalityFilter;
  visibleRosterColumnKeys: RosterColumnKey[];
  visibleRosterColumnWidths: RosterColumnWidths;
  visibleRosterTableWidth: number;
  setRosterTableElement: (element: HTMLDivElement | null) => void;
  onToggleLiteView: () => void;
  onResetColumnWidths: () => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSaveChoices: () => void;
  onOpenPreview: () => void;
  onExportMonitoring: () => void;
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

export function RosterSection({
  isMobile,
  totalPeopleCount,
  visiblePeople,
  choices,
  selectedCount,
  matchedCount,
  duplicateCount,
  unmatchedCount,
  choicesDirty,
  isLiteView,
  canEditAgenda,
  selectableCount,
  selectedSelectableCount,
  isSaving,
  isExportingMonitoring,
  matchingFilter,
  modalityFilter,
  visibleRosterColumnKeys,
  visibleRosterColumnWidths,
  visibleRosterTableWidth,
  setRosterTableElement,
  onToggleLiteView,
  onResetColumnWidths,
  onSelectAll,
  onDeselectAll,
  onSaveChoices,
  onOpenPreview,
  onExportMonitoring,
  onMatchingFilterChange,
  onModalityFilterChange,
  onStartResize,
  onMoveResize,
  onFinishResize,
  onKeyDownResize,
  onChangeChoice,
}: RosterSectionProps) {
  const tableEl = (
    <RosterTable
      people={visiblePeople}
      choices={choices}
      isLiteView={isLiteView}
      canEditAgenda={canEditAgenda}
      matchingFilter={matchingFilter}
      modalityFilter={modalityFilter}
      visibleRosterColumnKeys={visibleRosterColumnKeys}
      visibleRosterColumnWidths={visibleRosterColumnWidths}
      visibleRosterTableWidth={visibleRosterTableWidth}
      setRosterTableElement={setRosterTableElement}
      onMatchingFilterChange={onMatchingFilterChange}
      onModalityFilterChange={onModalityFilterChange}
      onStartResize={onStartResize}
      onMoveResize={onMoveResize}
      onFinishResize={onFinishResize}
      onKeyDownResize={onKeyDownResize}
      onChangeChoice={onChangeChoice}
    />
  );

  return (
    <section className="pel-panel overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75">
      <RosterToolbar
        totalPeopleCount={totalPeopleCount}
        visiblePeopleCount={visiblePeople.length}
        selectedCount={selectedCount}
        matchedCount={matchedCount}
        duplicateCount={duplicateCount}
        unmatchedCount={unmatchedCount}
        choicesDirty={choicesDirty}
        isLiteView={isLiteView}
        canEditAgenda={canEditAgenda}
        selectableCount={selectableCount}
        selectedSelectableCount={selectedSelectableCount}
        isSaving={isSaving}
        isExportingMonitoring={isExportingMonitoring}
        onToggleLiteView={onToggleLiteView}
        onResetColumnWidths={onResetColumnWidths}
        onSelectAll={onSelectAll}
        onDeselectAll={onDeselectAll}
        onSaveChoices={onSaveChoices}
        onOpenPreview={onOpenPreview}
        onExportMonitoring={onExportMonitoring}
      />

      {isMobile ? (
        <MobilePelantikanCards
          people={visiblePeople}
          choices={choices}
          canEditAgenda={canEditAgenda}
          isPendamping={isPendamping}
          isSelectablePerson={isSelectablePerson}
          getLookupLabel={lookupLabel}
          getLookupClass={lookupClass}
          onToggleSelect={(personId, selected) => onChangeChoice(personId, selected)}
          onToggleModality={(personId, modality) => onChangeChoice(personId, true, modality)}
          tableContent={tableEl}
        />
      ) : (
        tableEl
      )}

      <div className="border-t border-slate-800 px-5 py-3 text-xs leading-5 text-slate-400">
        Pegawai yang tidak ditemukan, NIP duplikat, atau tidak memiliki Unit Eselon II tidak dapat dipilih.
        Baris Pendamping pada kolom No selalu dikecualikan. Jika NIP terduplikasi, hanya kemunculan
        pertama yang dapat dipilih.
      </div>
    </section>
  );
}
