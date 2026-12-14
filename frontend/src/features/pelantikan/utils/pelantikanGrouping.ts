import type { PelantikanAgendaDetail, PelantikanAgendaPerson } from '../../../types';
import type {
  ChoiceState,
  DocumentPreviewGroup,
  DownloadableDocumentGroup,
  MatchingFilter,
  ModalityFilter,
} from '../types';
import { isPendamping, isSelectablePerson } from './pelantikanHelpers';

export function filterVisiblePeople(
  people: PelantikanAgendaPerson[],
  choices: ChoiceState,
  matchingFilter: MatchingFilter,
  modalityFilter: ModalityFilter,
): PelantikanAgendaPerson[] {
  return people.filter((person) => {
    const choice = choices[person.id] ?? { selected: false, modality: null };
    if (matchingFilter === 'pendamping') {
      if (!isPendamping(person)) return false;
    } else if (
      matchingFilter !== 'all'
      && (isPendamping(person) || person.lookup_status !== matchingFilter)
    ) {
      return false;
    }

    if (modalityFilter === 'unselected') return !choice.selected;
    if (modalityFilter !== 'all') {
      return choice.selected && choice.modality === modalityFilter;
    }
    return true;
  });
}

export function summarizeLookupCounts(people: PelantikanAgendaPerson[]): {
  matchedCount: number;
  duplicateCount: number;
  unmatchedCount: number;
} {
  const matchedCount = people.filter((person) => person.lookup_status === 'matched').length;
  const duplicateCount = people.filter((person) => person.lookup_status === 'duplicate').length;
  const unmatchedCount = people.length - matchedCount - duplicateCount;
  return { matchedCount, duplicateCount, unmatchedCount };
}

export function buildPreviewGroups(
  agenda: Pick<PelantikanAgendaDetail, 'workflow_mode' | 'import_strategy' | 'people'> | null,
  choices: ChoiceState,
): DocumentPreviewGroup[] {
  if (!agenda) return [];

  const groups = new Map<string, DocumentPreviewGroup>();
  const isolateSheets = agenda.workflow_mode === 'all_sheets'
    && agenda.import_strategy === 'isolated_sheets';

  for (const person of agenda.people) {
    const choice = choices[person.id];
    if (!choice?.selected || !choice.modality || !isSelectablePerson(person)) continue;
    const unit = person.unit_eselon_ii.trim();
    const sourceSheet = isolateSheets ? person.source_sheet ?? 'Sheet' : null;
    const key = `${sourceSheet ?? ''}\u0000${unit.toLowerCase()}`;
    const group = groups.get(key);

    if (group) {
      group.people.push(person);
      group.modalityCounts[choice.modality] += 1;
    } else {
      groups.set(key, {
        key,
        unit,
        unitKerjaId: person.unit_kerja_id,
        sourceSheet,
        people: [person],
        modalityCounts: {
          daring: choice.modality === 'daring' ? 1 : 0,
          luring: choice.modality === 'luring' ? 1 : 0,
        },
      });
    }
  }

  return Array.from(groups.values()).sort((left, right) => (
    (left.unitKerjaId ?? Number.MAX_SAFE_INTEGER)
      - (right.unitKerjaId ?? Number.MAX_SAFE_INTEGER)
    || left.unit.localeCompare(right.unit, 'id')
    || (left.sourceSheet ?? '').localeCompare(right.sourceSheet ?? '', 'id')
  ));
}

export function buildDownloadableGroups(
  previewGroups: DocumentPreviewGroup[],
  choices: ChoiceState,
): DownloadableDocumentGroup[] {
  const groups: DownloadableDocumentGroup[] = [];
  for (const group of previewGroups) {
    for (const modality of ['daring', 'luring'] as const) {
      const people = group.people.filter(
        (person) => choices[person.id]?.modality === modality,
      );
      if (people.length === 0) continue;
      groups.push({
        key: `${group.key}\u0000${modality}`,
        unit: group.unit,
        modality,
        personIds: people.map((person) => person.id),
        count: people.length,
      });
    }
  }
  return groups;
}
