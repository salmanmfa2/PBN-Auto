import { api } from './client';
import { uploadDataset } from './cleaning';
import type {
  DatasetPreview,
  MutationCategorySelection,
  MutationLookupResponse,
  MutationTalentFinderCountResponse,
  MutationTalentFinderFilterOptions,
  MutationTalentFinderSearchRequest,
  MutationTalentFinderSearchResponse,
  MutationWorkspace,
  MutationWorkspaceDatasetAnalysis,
  MutationWorkspaceDatasetState,
} from '../../types';

export async function listMutationWorkspaces(): Promise<MutationWorkspace[]> {
  const { data } = await api.get<MutationWorkspace[]>('/mutation-analysis/workspaces');
  return data;
}

export async function createMutationWorkspace(payload: {
  eselon_choice: 'Administrator' | 'Pengawas';
  title: string;
  tmt: string;
  description: string;
  status: 'Aktif' | 'Inaktif';
}): Promise<MutationWorkspace> {
  const { data } = await api.post<MutationWorkspace>(
    '/mutation-analysis/workspaces',
    payload,
  );
  return data;
}

export async function updateMutationWorkspace(
  workspaceId: string,
  payload: {
    title: string;
    tmt: string;
    description: string;
    status: 'Aktif' | 'Inaktif';
  },
): Promise<MutationWorkspace> {
  const { data } = await api.put<MutationWorkspace>(
    `/mutation-analysis/workspaces/${encodeURIComponent(workspaceId)}`,
    payload,
  );
  return data;
}

export async function assignMutationWorkspaceDataset(
  workspaceId: string,
  datasetId: string,
): Promise<MutationWorkspace> {
  const { data } = await api.put<MutationWorkspace>(
    `/mutation-analysis/workspaces/${encodeURIComponent(workspaceId)}/dataset`,
    { dataset_id: datasetId },
  );
  return data;
}

export async function restoreMutationWorkspaceDataset(
  workspaceId: string,
): Promise<MutationWorkspaceDatasetState> {
  const { data } = await api.post<MutationWorkspaceDatasetState>(
    `/mutation-analysis/workspaces/${encodeURIComponent(workspaceId)}/dataset/restore`,
  );
  return data;
}

export async function analyzeMutationWorkspaceDataset(
  workspaceId: string,
  sheetName: string,
): Promise<MutationWorkspaceDatasetAnalysis> {
  const { data } = await api.post<MutationWorkspaceDatasetAnalysis>(
    `/mutation-analysis/workspaces/${encodeURIComponent(workspaceId)}/dataset/analyze`,
    { sheet_name: sheetName },
  );
  return data;
}

export async function saveMutationWorkspaceCategories(
  workspaceId: string,
  sheetName: string,
  categories: MutationCategorySelection[],
): Promise<DatasetPreview> {
  const { data } = await api.put<DatasetPreview>(
    `/mutation-analysis/workspaces/${encodeURIComponent(workspaceId)}/categories`,
    { sheet_name: sheetName, categories },
  );
  return data;
}

export async function deleteMutationWorkspace(workspaceId: string): Promise<void> {
  await api.delete(`/mutation-analysis/workspaces/${encodeURIComponent(workspaceId)}`);
}

export async function uploadMutationWorkspaceFile(
  workspaceId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<DatasetPreview> {
  return uploadDataset(
    `/mutation-analysis/workspaces/${encodeURIComponent(workspaceId)}/upload`,
    file,
    onProgress,
  );
}

export async function splitFragmentPetikanPdf(
  file: File,
  pagesPerFragment: number,
  startMarker: string,
  endMarker: string,
  ignoredPages: string,
): Promise<{
  blob: Blob;
  ignoredPageCount: number;
  leftoverPageCount: number;
  fragmentCount: number;
}> {
  const form = new FormData();
  form.append('file', file);
  form.append('pages_per_fragment', String(pagesPerFragment));
  form.append('start_marker', startMarker);
  form.append('end_marker', endMarker);
  form.append('ignored_pages', ignoredPages);
  const response = await api.post<Blob>(
    '/fragment-petikan/split',
    form,
    {
      responseType: 'blob',
      timeout: 300_000,
    },
  );
  return {
    blob: response.data,
    ignoredPageCount: Number(response.headers['x-ignored-page-count'] ?? 0),
    leftoverPageCount: Number(response.headers['x-leftover-page-count'] ?? 0),
    fragmentCount: Number(response.headers['x-fragment-count'] ?? 0),
  };
}

export async function lookupMutationNips(nips: string[]): Promise<MutationLookupResponse> {
  const { data } = await api.post<MutationLookupResponse>(
    '/mutation-analysis/lookup-nips',
    { nips },
  );
  return data;
}

export async function getMutationTalentFinderFilterOptions(): Promise<MutationTalentFinderFilterOptions> {
  const { data } = await api.get<MutationTalentFinderFilterOptions>(
    '/mutation-analysis/talent-finder/filter-options',
  );
  return data;
}

export async function searchMutationTalentFinderEmployees(
  request: MutationTalentFinderSearchRequest,
): Promise<MutationTalentFinderSearchResponse> {
  const { data } = await api.post<MutationTalentFinderSearchResponse>(
    '/mutation-analysis/talent-finder/search',
    request,
  );
  return data;
}

export async function countMutationTalentFinderEmployees(
  request: MutationTalentFinderSearchRequest,
): Promise<MutationTalentFinderCountResponse> {
  const { data } = await api.post<MutationTalentFinderCountResponse>(
    '/mutation-analysis/talent-finder/count',
    request,
  );
  return data;
}
