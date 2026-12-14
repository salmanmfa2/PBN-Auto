import { useCallback, useMemo, useState } from 'react';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type {
  PelantikanAgendaDetail,
  PelantikanModality,
  PelantikanPersonChoice,
} from '../../../types';
import type { ChoiceState, MatchingFilter, ModalityFilter } from '../types';
import {
  filterVisiblePeople,
  summarizeLookupCounts,
} from '../utils/pelantikanGrouping';
import {
  choicesFromAgenda,
  getErrorMessage,
  hasSelectedPendamping,
  isSelectablePerson,
} from '../utils/pelantikanHelpers';

export interface UsePelantikanSelectionOptions {
  agendaId?: string;
  agenda: PelantikanAgendaDetail | null;
  setError: (error: string | null) => void;
  setNotice: (notice: string | null) => void;
  onChoicesSaved: (updated: PelantikanAgendaDetail) => void;
}

export function usePelantikanSelection({
  agendaId,
  agenda,
  setError,
  setNotice,
  onChoicesSaved,
}: UsePelantikanSelectionOptions) {
  const [choices, setChoices] = useState<ChoiceState>({});
  const [choicesDirty, setChoicesDirty] = useState(false);
  const [isSavingChoices, setIsSavingChoices] = useState(false);
  const [matchingFilter, setMatchingFilter] = useState<MatchingFilter>('all');
  const [modalityFilter, setModalityFilter] = useState<ModalityFilter>('all');

  const syncChoicesFromAgenda = useCallback((
    loadedAgenda: PelantikanAgendaDetail | null,
    options?: { markPendampingDirty?: boolean; resetFilters?: boolean },
  ) => {
    if (!loadedAgenda) {
      setChoices({});
      setChoicesDirty(false);
      setMatchingFilter('all');
      setModalityFilter('all');
      return;
    }

    setChoices(choicesFromAgenda(loadedAgenda));
    setChoicesDirty(
      Boolean(options?.markPendampingDirty) && hasSelectedPendamping(loadedAgenda),
    );
    if (options?.resetFilters) {
      setMatchingFilter('all');
      setModalityFilter('all');
    }
  }, []);

  const selectedCount = useMemo(
    () => Object.values(choices).filter((choice) => choice.selected).length,
    [choices],
  );

  const visiblePeople = useMemo(
    () => filterVisiblePeople(agenda?.people ?? [], choices, matchingFilter, modalityFilter),
    [agenda?.people, choices, matchingFilter, modalityFilter],
  );

  const selectableCount = useMemo(
    () => visiblePeople.filter(isSelectablePerson).length,
    [visiblePeople],
  );

  const selectedSelectableCount = useMemo(
    () => visiblePeople.filter(
      (person) => isSelectablePerson(person) && choices[person.id]?.selected,
    ).length,
    [choices, visiblePeople],
  );

  const { matchedCount, duplicateCount, unmatchedCount } = useMemo(
    () => summarizeLookupCounts(agenda?.people ?? []),
    [agenda?.people],
  );

  const changeChoice = useCallback((
    personId: number,
    selected: boolean,
    modality?: PelantikanModality | null,
  ) => {
    const person = agenda?.people.find((item) => item.id === personId);
    if (selected && (!person || !isSelectablePerson(person))) return;
    const nip = person?.nip?.trim();
    if (
      selected
      && person
      && nip
      && agenda?.people.some((other) => (
        other.id !== personId
        && other.nip?.trim() === nip
        && choices[other.id]?.selected
      ))
    ) {
      window.alert('NIP yang sama sudah dipilih pada baris lain. Pilih salah satu baris saja.');
      return;
    }

    setChoices((current) => ({
      ...current,
      [personId]: {
        selected,
        modality: selected
          ? modality ?? current[personId]?.modality ?? 'daring'
          : current[personId]?.modality ?? null,
      },
    }));
    setChoicesDirty(true);
    setNotice(null);
  }, [agenda?.people, choices, setNotice]);

  const selectAllSelectable = useCallback(() => {
    if (!agenda) return;
    const next = { ...choices };
    let changed = false;
    let skippedDuplicateRows = 0;

    for (const person of visiblePeople) {
      if (!isSelectablePerson(person)) continue;
      const current = next[person.id] ?? { selected: false, modality: null };
      if (!current.selected) {
        const nip = person.nip?.trim();
        const duplicateAlreadySelected = Boolean(nip) && agenda.people.some((other) => (
          other.id !== person.id
          && other.nip?.trim() === nip
          && next[other.id]?.selected
        ));
        if (duplicateAlreadySelected) {
          skippedDuplicateRows += 1;
          continue;
        }
        next[person.id] = { selected: true, modality: current.modality ?? 'daring' };
        changed = true;
      }
    }

    if (changed) {
      setChoices(next);
      setChoicesDirty(true);
      setNotice(null);
    }
    if (skippedDuplicateRows > 0) {
      window.alert(
        `${skippedDuplicateRows} baris tidak dipilih karena NIP yang sama sudah dipilih. Pilih salah satu baris saja.`,
      );
    }
  }, [agenda, choices, setNotice, visiblePeople]);

  const deselectAllSelectable = useCallback(() => {
    if (!agenda || selectedSelectableCount === 0) return;
    const next = { ...choices };
    for (const person of visiblePeople) {
      if (!isSelectablePerson(person) || !next[person.id]?.selected) continue;
      next[person.id] = { selected: false, modality: next[person.id]?.modality ?? null };
    }
    setChoices(next);
    setChoicesDirty(true);
    setNotice(null);
  }, [agenda, choices, selectedSelectableCount, setNotice, visiblePeople]);

  const saveChoices = useCallback(async () => {
    if (!agendaId) return;
    setError(null);
    setNotice(null);
    setIsSavingChoices(true);
    try {
      const payload: PelantikanPersonChoice[] = Object.entries(choices).map(([id, choice]) => ({
        id: Number(id),
        selected: choice.selected,
        modality: choice.modality,
      }));
      const updated = await pelantikanApi.savePelantikanPeople(agendaId, payload);
      setChoices(choicesFromAgenda(updated));
      setChoicesDirty(false);
      onChoicesSaved(updated);
      setNotice('Pilihan pegawai berhasil disimpan.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSavingChoices(false);
    }
  }, [agendaId, choices, onChoicesSaved, setError, setNotice]);

  return {
    choices,
    choicesDirty,
    isSavingChoices,
    matchingFilter,
    setMatchingFilter,
    modalityFilter,
    setModalityFilter,
    selectedCount,
    visiblePeople,
    selectableCount,
    selectedSelectableCount,
    matchedCount,
    duplicateCount,
    unmatchedCount,
    syncChoicesFromAgenda,
    changeChoice,
    selectAllSelectable,
    deselectAllSelectable,
    saveChoices,
  };
}
