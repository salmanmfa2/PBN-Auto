import axios from 'axios';
import type {
  PelantikanAgenda,
  PelantikanAgendaDetail,
  PelantikanAgendaFields,
  PelantikanAgendaSummary,
  PelantikanAgendaUploadResult,
  PelantikanImportStrategy,
  PelantikanPersonChoice,
  PelantikanWorkflowMode,
} from '../../types';
import { api } from './client';
import { downloadBlob } from './download';

async function normalizePelantikanError(error: unknown): Promise<never> {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const responseData = error.response?.data;
    if (responseData instanceof Blob) {
      try {
        const text = await responseData.text();
        const parsed = JSON.parse(text) as { detail?: unknown };
        if (typeof parsed.detail === 'string' && parsed.detail.trim()) {
          throw new Error(parsed.detail.trim());
        }
        if (text.trim()) {
          throw new Error(text.trim());
        }
      } catch (parseError) {
        if (parseError instanceof Error && !(parseError instanceof SyntaxError)) {
          throw parseError;
        }
      }
    }

    const detail = responseData?.detail;
    if (typeof detail === 'string' && detail.trim()) {
      throw new Error(detail.trim());
    }
    if (detail !== undefined) {
      throw new Error(JSON.stringify(detail));
    }
  }

  throw error;
}

export async function listPelantikanAgendas(): Promise<PelantikanAgendaSummary[]> {
  try {
    const { data } = await api.get<PelantikanAgendaSummary[]>('/undangan-pelantikan/agendas');
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function createPelantikanAgenda(
  payload: PelantikanAgendaFields,
  workflowMode: PelantikanWorkflowMode = 'single_sheet',
): Promise<PelantikanAgenda> {
  try {
    const { data } = await api.post<PelantikanAgenda>('/undangan-pelantikan/agendas', {
      ...payload,
      workflow_mode: workflowMode,
    });
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function getPelantikanAgenda(agendaId: string): Promise<PelantikanAgendaDetail> {
  try {
    const { data } = await api.get<PelantikanAgendaDetail>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}`,
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function updatePelantikanAgenda(
  agendaId: string,
  payload: PelantikanAgendaFields,
): Promise<PelantikanAgenda> {
  try {
    const { data } = await api.put<PelantikanAgenda>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}`,
      payload,
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function uploadPelantikanExcel(
  agendaId: string,
  file: File,
  sheetName?: string,
): Promise<PelantikanAgendaUploadResult> {
  const form = new FormData();
  form.append('file', file);
  try {
    const { data } = await api.post<PelantikanAgendaUploadResult>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/upload`,
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        params: sheetName ? { sheet_name: sheetName } : undefined,
      },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function uploadPelantikanExcelAllSheets(
  agendaId: string,
  file: File,
): Promise<PelantikanAgendaUploadResult> {
  const form = new FormData();
  form.append('file', file);
  try {
    const { data } = await api.post<PelantikanAgendaUploadResult>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/upload-all-sheets`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function uploadPelantikanExcelWithStrategy(
  agendaId: string,
  file: File,
  importStrategy: PelantikanImportStrategy,
  sheetNames: string[] = [],
): Promise<PelantikanAgendaUploadResult> {
  const form = new FormData();
  form.append('file', file);
  form.append('import_strategy', importStrategy);
  sheetNames.forEach((sheetName) => form.append('sheet_names', sheetName));
  try {
    const { data } = await api.post<PelantikanAgendaUploadResult>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/upload-sheets`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function listPelantikanWorkbookSheets(
  agendaId: string,
  file: File,
): Promise<string[]> {
  const form = new FormData();
  form.append('file', file);
  try {
    const { data } = await api.post<string[]>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/sheets`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function savePelantikanPeople(
  agendaId: string,
  people: PelantikanPersonChoice[],
): Promise<PelantikanAgendaDetail> {
  try {
    const { data } = await api.put<PelantikanAgendaDetail>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/people`,
      { people },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function generatePelantikanDocuments(agendaId: string): Promise<Blob> {
  try {
    const { data } = await api.post<Blob>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/generate`,
      undefined,
      { responseType: 'blob' },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function generateSelectedPelantikanDocuments(
  agendaId: string,
  personIds: number[],
): Promise<Blob> {
  try {
    const { data } = await api.post<Blob>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/generate-selected`,
      { person_ids: personIds },
      { responseType: 'blob' },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function generatePelantikanAppendix(agendaId: string): Promise<Blob> {
  try {
    const { data } = await api.post<Blob>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/appendix`,
      undefined,
      { responseType: 'blob' },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function exportPelantikanMonitoring(agendaId: string): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      `/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}/monitoring-export`,
      { responseType: 'blob' },
    );
    return data;
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export async function deletePelantikanAgenda(agendaId: string): Promise<void> {
  try {
    await api.delete(`/undangan-pelantikan/agendas/${encodeURIComponent(agendaId)}`);
  } catch (error: unknown) {
    return normalizePelantikanError(error);
  }
}

export function downloadPelantikanDocuments(blob: Blob, filename: string): void {
  downloadBlob(blob, filename);
}

export function downloadPelantikanAppendix(blob: Blob, filename: string): void {
  downloadBlob(blob, filename);
}

export function downloadPelantikanMonitoring(blob: Blob, filename: string): void {
  downloadBlob(blob, filename);
}
