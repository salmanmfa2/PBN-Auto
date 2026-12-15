import axios from 'axios';
import { api } from './client';
import type {
  AbkMutationEmployeeLookupResponse,
  AbkMutationImportResponse,
  AbkMutationSimulationDetailResponse,
  AbkMutationSimulationListResponse,
  AbkMutationSimulationSummary,
  PbnAbkMapResponse,
  PbnDashboardFilters,
  PbnDashboardPeopleResponse,
  PbnDashboardResponse,
  PbnDashboardRetirementPeopleResponse,
  PbnDashboardRotationPeopleResponse,
  PbnDownloadColumnsResponse,
  PbnDownloadRequest,
} from '../../types';

export async function getPbnDashboard(
  datasetId: string,
  sheetName: string,
  filters: PbnDashboardFilters,
): Promise<PbnDashboardResponse> {
  const { data } = await api.post<PbnDashboardResponse>(
    `/insights/pbn/dashboard/${datasetId}`,
    filters,
    { params: { sheet_name: sheetName } },
  );
  return data;
}

export async function getPbnDashboardPeople(
  datasetId: string,
  sheetName: string,
  filters: PbnDashboardFilters,
): Promise<PbnDashboardPeopleResponse> {
  const { data } = await api.post<PbnDashboardPeopleResponse>(
    `/insights/pbn/dashboard/${datasetId}/people`,
    filters,
    { params: { sheet_name: sheetName } },
  );
  return data;
}

export async function getPbnOpenDatabaseDashboard(
  filters: PbnDashboardFilters,
): Promise<PbnDashboardResponse> {
  const { data } = await api.post<PbnDashboardResponse>(
    '/insights/pbn/database/dashboard',
    filters,
  );
  return data;
}

export async function getPbnOpenDatabaseDashboardPeople(
  filters: PbnDashboardFilters,
): Promise<PbnDashboardPeopleResponse> {
  const { data } = await api.post<PbnDashboardPeopleResponse>(
    '/insights/pbn/database/dashboard/people',
    filters,
  );
  return data;
}

export async function getPbnOpenDatabaseRetirementPeople(
  filters: PbnDashboardFilters,
  horizonMonths = 3,
): Promise<PbnDashboardRetirementPeopleResponse> {
  const { data } = await api.post<PbnDashboardRetirementPeopleResponse>(
    '/insights/pbn/database/dashboard/retirement-people',
    filters,
    { params: { horizon_months: horizonMonths } },
  );
  return data;
}

export async function getPbnOpenDatabaseRotationPeople(
  filters: PbnDashboardFilters,
): Promise<PbnDashboardRotationPeopleResponse> {
  const { data } = await api.post<PbnDashboardRotationPeopleResponse>(
    '/insights/pbn/database/dashboard/rotation-people',
    filters,
  );
  return data;
}

export async function getPbnOpenDatabaseAbkMap(
  filters: PbnDashboardFilters,
): Promise<PbnAbkMapResponse> {
  const { data } = await api.post<PbnAbkMapResponse>(
    '/insights/pbn/database/dashboard/abk-map',
    filters,
  );
  return data;
}

export async function listAbkMutationSimulations(): Promise<AbkMutationSimulationListResponse> {
  const { data } = await api.get<AbkMutationSimulationListResponse>(
    '/insights/pbn/database/abk-simulations',
  );
  return data;
}

export async function createAbkMutationSimulation(payload: {
  name: string;
  description?: string | null;
}): Promise<AbkMutationSimulationSummary> {
  const { data } = await api.post<AbkMutationSimulationSummary>(
    '/insights/pbn/database/abk-simulations',
    payload,
  );
  return data;
}

export async function updateAbkMutationSimulation(
  simulationId: number,
  payload: { name?: string; description?: string | null },
): Promise<AbkMutationSimulationSummary> {
  const { data } = await api.patch<AbkMutationSimulationSummary>(
    `/insights/pbn/database/abk-simulations/${simulationId}`,
    payload,
  );
  return data;
}

export async function deleteAbkMutationSimulation(simulationId: number): Promise<void> {
  await api.delete(`/insights/pbn/database/abk-simulations/${simulationId}`);
}

export async function finalizeAbkMutationSimulation(
  simulationId: number,
): Promise<AbkMutationSimulationDetailResponse> {
  const { data } = await api.post<AbkMutationSimulationDetailResponse>(
    `/insights/pbn/database/abk-simulations/${simulationId}/finalize`,
  );
  return data;
}

export async function revertAbkMutationSimulation(
  simulationId: number,
): Promise<AbkMutationSimulationDetailResponse> {
  const { data } = await api.post<AbkMutationSimulationDetailResponse>(
    `/insights/pbn/database/abk-simulations/${simulationId}/revert`,
  );
  return data;
}

export async function getAbkMutationSimulationDetail(
  simulationId: number,
): Promise<AbkMutationSimulationDetailResponse> {
  const { data } = await api.get<AbkMutationSimulationDetailResponse>(
    `/insights/pbn/database/abk-simulations/${simulationId}`,
  );
  return data;
}

export async function searchAbkMutationEmployees(
  query: string,
  limit = 30,
): Promise<AbkMutationEmployeeLookupResponse> {
  const { data } = await api.get<AbkMutationEmployeeLookupResponse>(
    '/insights/pbn/database/abk-simulations/employee-lookup',
    { params: { q: query, limit } },
  );
  return data;
}

export async function upsertAbkMutationSimulationItem(
  simulationId: number,
  payload: {
    nip: string;
    target_unit_id?: number | null;
    target_unit_name?: string | null;
    notes?: string | null;
  },
): Promise<AbkMutationSimulationDetailResponse> {
  const { data } = await api.post<AbkMutationSimulationDetailResponse>(
    `/insights/pbn/database/abk-simulations/${simulationId}/items`,
    payload,
  );
  return data;
}

export async function bulkUpsertAbkMutationSimulationItems(
  simulationId: number,
  items: Array<{
    nip: string;
    target_unit_id?: number | null;
    target_unit_name?: string | null;
    notes?: string | null;
  }>,
): Promise<AbkMutationSimulationDetailResponse> {
  const { data } = await api.post<AbkMutationSimulationDetailResponse>(
    `/insights/pbn/database/abk-simulations/${simulationId}/items/bulk`,
    { items },
  );
  return data;
}

export async function deleteAbkMutationSimulationItem(
  simulationId: number,
  itemId: number,
): Promise<AbkMutationSimulationDetailResponse> {
  const { data } = await api.delete<AbkMutationSimulationDetailResponse>(
    `/insights/pbn/database/abk-simulations/${simulationId}/items/${itemId}`,
  );
  return data;
}

export async function downloadAbkMutationSimulationTemplate(): Promise<Blob> {
  const { data } = await api.get<Blob>(
    '/insights/pbn/database/abk-simulations/template',
    { responseType: 'blob' },
  );
  return data;
}

export async function importAbkMutationSimulationExcel(
  simulationId: number,
  file: File,
  mode: 'append' | 'replace' = 'append',
): Promise<AbkMutationImportResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mode', mode);
  const { data } = await api.post<AbkMutationImportResponse>(
    `/insights/pbn/database/abk-simulations/${simulationId}/import`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

export async function getPbnOpenDownloadColumns(
  filters: PbnDashboardFilters,
): Promise<PbnDownloadColumnsResponse> {
  const { data } = await api.post<PbnDownloadColumnsResponse>(
    '/insights/pbn/database/download/columns',
    filters,
  );
  return data;
}

export async function downloadPbnOpenDataset(
  payload: PbnDownloadRequest,
): Promise<Blob> {
  try {
    const { data } = await api.post<Blob>(
      '/insights/pbn/database/download',
      payload,
      { responseType: 'blob' },
    );
    return data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      let detail: string | null = null;
      try {
        const raw = await error.response.data.text();
        const parsed = JSON.parse(raw) as { detail?: unknown };
        if (typeof parsed.detail === 'string' && parsed.detail.trim()) {
          detail = parsed.detail.trim();
        }
      } catch {
        // Ignore blob/JSON parse errors and fall back to Axios error
      }
      if (detail) {
        throw new Error(detail);
      }
    }
    throw error;
  }
}
