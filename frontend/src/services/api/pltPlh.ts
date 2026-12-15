import { api } from './client';
import { downloadBlob } from './download';
import type {
  PltPlhEmployeeOption,
  PltPlhMonitoringRecord,
  PltPlhRecordFields,
} from '../../types';

export async function getPltPlhRecords(): Promise<PltPlhMonitoringRecord[]> {
  const { data } = await api.get<PltPlhMonitoringRecord[]>('/plt-plh/records');
  return data;
}

export async function searchPltPlhEmployees(query: string): Promise<PltPlhEmployeeOption[]> {
  const { data } = await api.get<PltPlhEmployeeOption[]>('/plt-plh/employees', {
    params: { q: query },
  });
  return data;
}

export async function getPltPlhNotifications(): Promise<PltPlhMonitoringRecord[]> {
  const { data } = await api.get<PltPlhMonitoringRecord[]>('/plt-plh/notifications');
  return data;
}

export async function createPltPlhRecord(fields: PltPlhRecordFields): Promise<PltPlhMonitoringRecord> {
  const { data } = await api.post<PltPlhMonitoringRecord>('/plt-plh/records', fields);
  return data;
}

export async function updatePltPlhRecord(
  recordId: number,
  fields: PltPlhRecordFields,
): Promise<PltPlhMonitoringRecord> {
  const { data } = await api.put<PltPlhMonitoringRecord>(`/plt-plh/records/${recordId}`, fields);
  return data;
}

export async function setPltPlhRecordActive(
  recordId: number,
  isActive: boolean,
): Promise<PltPlhMonitoringRecord> {
  const { data } = await api.patch<PltPlhMonitoringRecord>(`/plt-plh/records/${recordId}/active`, {
    is_active: isActive,
  });
  return data;
}

export async function deletePltPlhRecord(recordId: number): Promise<void> {
  await api.delete(`/plt-plh/records/${recordId}`);
}

export async function downloadPltPlhRecords(): Promise<void> {
  const { data } = await api.get<Blob>('/plt-plh/records/export', { responseType: 'blob' });
  downloadBlob(data, 'manajemen_plt_plh.xlsx');
}
