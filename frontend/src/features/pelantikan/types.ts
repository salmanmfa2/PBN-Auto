import type { PelantikanAgendaPerson, PelantikanModality } from '../../types';

export type { RosterColumnKey, RosterColumnWidths } from './utils/rosterColumns';

export type ChoiceEntry = {
  selected: boolean;
  modality: PelantikanModality | null;
};

export type ChoiceState = Record<number, ChoiceEntry>;

export type MatchingFilter =
  | 'all'
  | 'matched'
  | 'duplicate'
  | 'not_found'
  | 'missing_nip'
  | 'pendamping';

export type ModalityFilter = 'all' | 'daring' | 'luring' | 'unselected';

export type DocumentPreviewGroup = {
  key: string;
  unit: string;
  unitKerjaId: number | null;
  sourceSheet: string | null;
  people: PelantikanAgendaPerson[];
  modalityCounts: Record<PelantikanModality, number>;
};

export type DownloadableDocumentGroup = {
  key: string;
  unit: string;
  modality: PelantikanModality;
  personIds: number[];
  count: number;
};
