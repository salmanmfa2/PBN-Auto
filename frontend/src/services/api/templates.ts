import axios from 'axios';
import type {
  TemplateInspectionResponse,
  TemplatePreviewSummaryResponse,
  TemplateSlotDetailResponse,
  TemplateSlotKey,
  TemplateSlotListResponse,
  TemplateVersionActionResponse,
  TemplateVersionCreateResponse,
} from '../../features/templates/types';
import { api } from './client';

async function parseBlobError(error: unknown): Promise<Error | null> {
  if (!axios.isAxiosError(error) || !(error.response?.data instanceof Blob)) {
    return null;
  }

  try {
    const raw = await error.response.data.text();
    const parsed = JSON.parse(raw) as { detail?: unknown };
    if (typeof parsed.detail === 'string' && parsed.detail.trim()) {
      return new Error(parsed.detail.trim());
    }
  } catch {
    // Fall back to the original Axios error when the Blob is not JSON.
  }

  return null;
}

async function throwForBlobError(error: unknown): Promise<never> {
  const parsedError = await parseBlobError(error);
  throw parsedError ?? error;
}

function getHeaderValue(
  headers: unknown,
  name: string,
): string | null {
  if (!headers || typeof headers !== 'object') return null;

  const record = headers as Record<string, unknown>;
  const direct = record[name] ?? record[name.toLowerCase()];
  if (typeof direct === 'string') return direct;
  if (Array.isArray(direct) && typeof direct[0] === 'string') return direct[0];
  return null;
}

function decodeContentDispositionFilename(value: string | null): string | null {
  if (!value) return null;

  const utfFilenameMatch = value.match(/filename\*\s*=([^;]+)/i);
  if (utfFilenameMatch) {
    let candidate = utfFilenameMatch[1].trim().replace(/^"(.*)"$/, '$1');
    if (/^UTF-8''/i.test(candidate)) {
      candidate = candidate.slice(7);
    }
    try {
      return decodeURIComponent(candidate);
    } catch {
      return candidate;
    }
  }

  const filenameMatch = value.match(/filename\s*=([^;]+)/i);
  if (!filenameMatch) return null;
  return filenameMatch[1].trim().replace(/^"(.*)"$/, '$1');
}

export async function listTemplateSlots(): Promise<TemplateSlotListResponse> {
  const { data } = await api.get<TemplateSlotListResponse>('/api/templates/slots');
  return data;
}

export async function getTemplateSlotDetail(
  slotKey: TemplateSlotKey,
): Promise<TemplateSlotDetailResponse> {
  const { data } = await api.get<TemplateSlotDetailResponse>(
    `/api/templates/${encodeURIComponent(slotKey)}`,
  );
  return data;
}

export async function inspectTemplateFile(
  slotKey: TemplateSlotKey,
  file: File,
): Promise<TemplateInspectionResponse> {
  const formData = new FormData();
  formData.append('file', file, file.name);

  const { data } = await api.post<TemplateInspectionResponse>(
    `/api/templates/${encodeURIComponent(slotKey)}/inspect`,
    formData,
  );
  return data;
}

export async function uploadTemplateVersion(
  slotKey: TemplateSlotKey,
  file: File,
  options?: { notes?: string; activate?: boolean },
): Promise<TemplateVersionCreateResponse> {
  const formData = new FormData();
  formData.append('file', file, file.name);
  if (options?.notes !== undefined) {
    formData.append('notes', options.notes);
  }
  if (options?.activate !== undefined) {
    formData.append('activate', String(options.activate));
  }

  const { data } = await api.post<TemplateVersionCreateResponse>(
    `/api/templates/${encodeURIComponent(slotKey)}/versions`,
    formData,
  );
  return data;
}

export async function activateTemplateVersion(
  slotKey: TemplateSlotKey,
  versionId: number,
  confirmWarnings = false,
): Promise<TemplateVersionActionResponse> {
  const { data } = await api.post<TemplateVersionActionResponse>(
    `/api/templates/${encodeURIComponent(slotKey)}/versions/${encodeURIComponent(versionId)}/activate`,
    { confirm_warnings: confirmWarnings },
  );
  return data;
}

export async function resetTemplateSlotToDefault(
  slotKey: TemplateSlotKey,
  reason?: string,
): Promise<TemplateSlotDetailResponse> {
  const payload = reason === undefined ? {} : { reason };
  const { data } = await api.post<TemplateSlotDetailResponse>(
    `/api/templates/${encodeURIComponent(slotKey)}/reset-default`,
    payload,
  );
  return data;
}

export async function deleteTemplateVersion(
  slotKey: TemplateSlotKey,
  versionId: number,
): Promise<{ deleted: boolean; version_id: number }> {
  const { data } = await api.delete<{ deleted: boolean; version_id: number }>(
    `/api/templates/${encodeURIComponent(slotKey)}/versions/${encodeURIComponent(versionId)}`,
  );
  return data;
}

export async function downloadBundledDefaultTemplate(
  slotKey: TemplateSlotKey,
): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      `/api/templates/${encodeURIComponent(slotKey)}/default/download`,
      { responseType: 'blob' },
    );
    return data;
  } catch (error: unknown) {
    return throwForBlobError(error);
  }
}

export async function downloadTemplateVersion(
  slotKey: TemplateSlotKey,
  versionId: number,
): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      `/api/templates/${encodeURIComponent(slotKey)}/versions/${encodeURIComponent(versionId)}/download`,
      { responseType: 'blob' },
    );
    return data;
  } catch (error: unknown) {
    return throwForBlobError(error);
  }
}

export async function previewTemplateDownload(
  slotKey: TemplateSlotKey,
  params?: { file?: File; versionId?: number },
): Promise<{ blob: Blob; filename: string; validationStatus: string | null }> {
  const formData = new FormData();
  if (params?.file) {
    formData.append('file', params.file, params.file.name);
  }
  if (params?.versionId !== undefined) {
    formData.append('version_id', String(params.versionId));
  }
  const body = params?.file || params?.versionId !== undefined ? formData : undefined;

  try {
    const response = await api.post<Blob>(
      `/api/templates/${encodeURIComponent(slotKey)}/preview`,
      body,
      {
        params: { mode: 'download' },
        responseType: 'blob',
      },
    );
    const contentDisposition = getHeaderValue(
      response.headers,
      'content-disposition',
    );
    const filename =
      decodeContentDispositionFilename(contentDisposition)
      ?? `preview_${slotKey}`;
    const validationStatus =
      getHeaderValue(response.headers, 'x-template-validation-status');

    return { blob: response.data, filename, validationStatus };
  } catch (error: unknown) {
    return throwForBlobError(error);
  }
}

export async function previewTemplateSummary(
  slotKey: TemplateSlotKey,
  params?: { file?: File; versionId?: number },
): Promise<TemplatePreviewSummaryResponse> {
  const formData = new FormData();
  if (params?.file) {
    formData.append('file', params.file, params.file.name);
  }
  if (params?.versionId !== undefined) {
    formData.append('version_id', String(params.versionId));
  }
  const body = params?.file || params?.versionId !== undefined ? formData : undefined;

  try {
    const { data } = await api.post<TemplatePreviewSummaryResponse>(
      `/api/templates/${encodeURIComponent(slotKey)}/preview`,
      body,
      { params: { mode: 'summary' } },
    );
    return data;
  } catch (error: unknown) {
    return throwForBlobError(error);
  }
}
