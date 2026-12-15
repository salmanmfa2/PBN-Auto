import axios from 'axios';
import { api } from './client';
import type {
  AdminUserPayload,
  AdminUserUpdatePayload,
  AuthUser,
  DatabaseMaintenancePreview,
  DatabaseMaintenanceResult,
  DatabaseMaintenanceTarget,
  FeedbackSubmitPayload,
  LegacyDatabaseUploadPreview,
  LegacyDatabaseUploadResult,
  PbnOpenCsvValidation,
  PbnOpenDataSourceSyncStatus,
  UnitStandardImportResponse,
  UnitStandardItem,
  UnitStandardListResponse,
  UnitZona,
  UserFeedback,
} from '../../types';

function getAdminDatabaseError(error: unknown): Error {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data.detail;
    if (typeof detail === 'string') return new Error(detail);
  }
  return error instanceof Error ? error : new Error(String(error));
}

export async function listAdminUsers(): Promise<AuthUser[]> {
  const { data } = await api.get<AuthUser[]>('/admin/users');
  return data;
}

export async function createAdminUser(payload: AdminUserPayload): Promise<AuthUser> {
  const { data } = await api.post<AuthUser>('/admin/users', payload);
  return data;
}

export async function updateAdminUser(
  username: string,
  payload: AdminUserUpdatePayload,
): Promise<AuthUser> {
  const { data } = await api.put<AuthUser>(
    `/admin/users/${encodeURIComponent(username)}`,
    payload,
  );
  return data;
}

export async function deleteAdminUser(username: string): Promise<void> {
  await api.delete(`/admin/users/${encodeURIComponent(username)}`);
}

export async function submitUserFeedback(payload: FeedbackSubmitPayload): Promise<UserFeedback> {
  const { data } = await api.post<UserFeedback>('/feedback', payload);
  return data;
}

export async function listAdminFeedback(): Promise<UserFeedback[]> {
  const { data } = await api.get<UserFeedback[]>('/feedback');
  return data;
}

export async function deleteAdminFeedback(feedbackId: number): Promise<void> {
  await api.delete(`/feedback/${feedbackId}`);
}

export async function clearAdminFeedback(): Promise<{ deleted_count: number }> {
  const { data } = await api.delete<{ deleted_count: number }>('/feedback');
  return data;
}

export async function validatePbnOpenCsv(file: File): Promise<PbnOpenCsvValidation> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<PbnOpenCsvValidation>('/admin/pbnopen-data-source/validate', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function getPbnOpenDataSourceSyncStatus(): Promise<PbnOpenDataSourceSyncStatus> {
  const { data } = await api.get<PbnOpenDataSourceSyncStatus>(
    '/admin/pbnopen-data-source/status',
  );
  return data;
}

export async function replacePbnOpenCsv(file: File): Promise<{ message: string; row_count: number }> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<{ message: string; row_count: number }>(
    '/admin/pbnopen-data-source/replace',
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

export async function syncDtEmployeeFromPbnOpen(): Promise<{ message: string; row_count: number }> {
  try {
    const { data } = await api.post<{ message: string; row_count: number }>(
      '/admin/dt-employee/sync',
    );
    return data;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function getDatabaseMaintenanceTargets(): Promise<DatabaseMaintenanceTarget[]> {
  try {
    const { data } = await api.get<{ tables: DatabaseMaintenanceTarget[] }>(
      '/admin/database/tables',
    );
    return data.tables;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function previewDatabaseMaintenanceCsv(
  targetKey: string,
  file: File,
): Promise<DatabaseMaintenancePreview> {
  const form = new FormData();
  form.append('file', file);
  try {
    const { data } = await api.post<DatabaseMaintenancePreview>(
      `/admin/database/${encodeURIComponent(targetKey)}/preview`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function applyDatabaseMaintenanceCsv(
  targetKey: string,
  file: File,
): Promise<DatabaseMaintenanceResult> {
  const form = new FormData();
  form.append('file', file);
  try {
    const { data } = await api.post<DatabaseMaintenanceResult>(
      `/admin/database/${encodeURIComponent(targetKey)}/apply`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function previewLegacyDatabaseUpload(
  year: number,
  quarter: number,
  file: File,
): Promise<LegacyDatabaseUploadPreview> {
  const form = new FormData();
  form.append('year', String(year));
  form.append('quarter', String(quarter));
  form.append('file', file);
  try {
    const { data } = await api.post<LegacyDatabaseUploadPreview>(
      '/admin/legacy-database/validate',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function createLegacyDatabaseUpload(
  year: number,
  quarter: number,
  file: File,
): Promise<LegacyDatabaseUploadResult> {
  const form = new FormData();
  form.append('year', String(year));
  form.append('quarter', String(quarter));
  form.append('file', file);
  try {
    const { data } = await api.post<LegacyDatabaseUploadResult>(
      '/admin/legacy-database/create',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function previewDatabaseEmployeeSync(
  targetKey: string,
): Promise<DatabaseMaintenancePreview> {
  try {
    const { data } = await api.post<DatabaseMaintenancePreview>(
      `/admin/database/${encodeURIComponent(targetKey)}/sync/preview`,
    );
    return data;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function syncDatabaseEmployeeTable(
  targetKey: string,
): Promise<DatabaseMaintenanceResult> {
  try {
    const { data } = await api.post<DatabaseMaintenanceResult>(
      `/admin/database/${encodeURIComponent(targetKey)}/sync`,
    );
    return data;
  } catch (error) {
    throw getAdminDatabaseError(error);
  }
}

export async function listUnitStandards(): Promise<UnitStandardListResponse> {
  const { data } = await api.get<UnitStandardListResponse>('/admin/unit-standards');
  return data;
}

export async function bulkUpdateUnitStandards(
  items: Array<{ id: number; total_standard: number | null; staff_standard: number | null; zona?: UnitZona | null }>,
): Promise<UnitStandardListResponse> {
  const { data } = await api.put<UnitStandardListResponse>('/admin/unit-standards/bulk', { items });
  return data;
}

export async function syncUnitLocations(): Promise<UnitStandardListResponse> {
  const { data } = await api.post<UnitStandardListResponse>('/admin/unit-standards/sync-locations');
  return data;
}

export async function setUnitStandardActive(
  unitId: number,
  isActive: boolean,
): Promise<UnitStandardItem> {
  const { data } = await api.patch<UnitStandardItem>(
    `/admin/unit-standards/${unitId}/active`,
    { is_active: isActive },
  );
  return data;
}

export async function downloadUnitStandardsTemplate(): Promise<Blob> {
  const { data } = await api.get<Blob>('/admin/unit-standards/template', {
    responseType: 'blob',
  });
  return data;
}

export async function importUnitStandardsFile(file: File): Promise<UnitStandardImportResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post<UnitStandardImportResponse>(
    '/admin/unit-standards/import',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}
