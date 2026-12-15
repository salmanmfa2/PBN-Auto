import { api } from './client';
import type {
  MpkDocumentFields,
  MpkDocumentListResponse,
  MpkDocumentRecord,
  MpkDocumentStatusFilter,
  MpkDocumentVersionFields,
} from '../../types';

export async function getMpkDocuments(params: {
  search?: string;
  cluster?: string;
  status?: MpkDocumentStatusFilter;
  page?: number;
  page_size?: number;
} = {}): Promise<MpkDocumentListResponse> {
  const { data } = await api.get<MpkDocumentListResponse>('/mpk-documents', {
    params,
  });
  return data;
}

export async function createMpkDocument(
  fields: MpkDocumentFields,
): Promise<MpkDocumentRecord> {
  const { data } = await api.post<MpkDocumentRecord>('/mpk-documents', {
    ...fields,
    description: fields.description.trim() || null,
    custom_cluster: fields.cluster === 'Other'
      ? fields.custom_cluster.trim()
      : null,
  });
  return data;
}

export async function createMpkDocumentVersion(
  fields: MpkDocumentVersionFields,
): Promise<MpkDocumentRecord> {
  const { data } = await api.post<MpkDocumentRecord>(
    '/mpk-documents/versions',
    fields,
  );
  return data;
}

export async function updateMpkDocument(
  documentId: number,
  fields: MpkDocumentFields,
): Promise<MpkDocumentRecord> {
  const { data } = await api.put<MpkDocumentRecord>(`/mpk-documents/${documentId}`, {
    ...fields,
    description: fields.description.trim() || null,
    custom_cluster: fields.cluster === 'Other'
      ? fields.custom_cluster.trim()
      : null,
  });
  return data;
}

export async function archiveMpkDocument(
  documentId: number,
  password: string | null = null,
): Promise<MpkDocumentRecord> {
  const { data } = await api.post<MpkDocumentRecord>(
    `/mpk-documents/${documentId}/archive`,
    { password },
  );
  return data;
}

export async function restoreMpkDocument(
  documentId: number,
  password: string | null = null,
): Promise<MpkDocumentRecord> {
  const { data } = await api.post<MpkDocumentRecord>(
    `/mpk-documents/${documentId}/restore`,
    { password },
  );
  return data;
}

export async function deleteMpkDocumentVersion(
  documentId: number,
  password: string | null = null,
): Promise<void> {
  await api.delete(`/mpk-documents/${documentId}`, {
    data: { password },
  });
}

export async function permanentlyDeleteMpkDocument(
  documentId: number,
  password: string | null = null,
): Promise<void> {
  await api.delete(`/mpk-documents/${documentId}/permanent`, {
    data: { password },
  });
}

export async function openMpkDocument(
  documentId: number,
  password: string,
): Promise<{ document_url: string }> {
  const { data } = await api.post<{ document_url: string }>(
    `/mpk-documents/${documentId}/open`,
    { password: password || null },
  );
  return data;
}

export async function refreshMpkDocument(
  documentId: number,
  password: string | null = null,
): Promise<MpkDocumentRecord> {
  const { data } = await api.post<MpkDocumentRecord>(
    `/mpk-documents/${documentId}/refresh`,
    { password },
  );
  return data;
}
