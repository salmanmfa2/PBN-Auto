import type {
  CandidatePreparationCandidate,
  CandidatePreparationPriority,
  CandidatePreparationWorkspace,
  CandidatePreparationWorkspacePayload,
} from '../../../types';

export const ELIGIBLE_ESELON_IDS = [2, 3, 4, 6];

const PRIORITY_ORDER: Record<CandidatePreparationPriority, number> = {
  high: 0,
  med: 1,
  low: 2,
};

export type WorkspaceFormState = CandidatePreparationWorkspacePayload;

export type ConfirmAction =
  | { type: 'delete-workspace'; workspace: CandidatePreparationWorkspace }
  | { type: 'remove-candidate'; candidate: CandidatePreparationCandidate };

export const CANDIDATE_STAGE_FIELDS = [
  ['nip', 'NIP'],
  ['nama', 'Nama Gelar'],
  ['jabatan', 'Jabatan'],
  ['eselon', 'Eselon'],
  ['unit_eselon_ii', 'Unit Eselon II'],
  ['unit_eselon_iii', 'Unit Eselon III'],
  ['gol', 'Gol'],
  ['pangkat', 'Pangkat'],
  ['pendidikan', 'Pendidikan Terakhir'],
  ['jurusan', 'Jurusan'],
  ['universitas', 'Universitas/Sekolah Tinggi'],
  ['tmt_jabatan', 'TMT Jabatan'],
  ['tanggal_lahir', 'Tanggal Lahir'],
] as const;

export function todayInputValue(): string {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
}

export function emptyWorkspaceForm(): WorkspaceFormState {
  return {
    workspace_name: '',
    target_jabatan: '',
    date: todayInputValue(),
    priority: 'med',
    output_style: 'Single',
  };
}

export function displayDate(value: string): string {
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    const data = response?.data;
    if (typeof data === 'object' && data !== null && 'detail' in data) {
      const detail = (data as { detail?: unknown }).detail;
      if (typeof detail === 'string') return detail;
    }
  }
  return error instanceof Error ? error.message : String(error);
}

export function sortWorkspaces(
  workspaces: CandidatePreparationWorkspace[],
): CandidatePreparationWorkspace[] {
  return [...workspaces].sort((left, right) => (
    PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority]
    || right.updated_at.localeCompare(left.updated_at)
  ));
}

export function isEligible(candidate: CandidatePreparationCandidate): boolean {
  return candidate.eselon_id !== null
    && ELIGIBLE_ESELON_IDS.includes(candidate.eselon_id);
}
