import axios from 'axios';
import { api } from '../../../services/api/client';
import type { PerformanceAnalysisResponse, PerformanceDashboardResponse, PerformanceGroupBy, PerformanceInsight, PerformanceRecord, PerformanceRecordsResponse, PerformanceRecordFilterOptions, PerformanceRecordMutationRequest, PerformanceRecordMutationResponse, PerformanceReferenceEmployee, PerformanceFormulaRestoreResult, PerformanceRecordAuditEntry, WildcardCompareResponse, PerformanceEmployeeSource, PerformanceEmployeeSourceOption, PerformanceCorrectionSyncPreview, PerformanceCorrectionSyncResult, PerformanceCorrectionSourceYear, PerformanceCorrectionEditRequest, PerformanceCorrectionEditResult, PerformanceCorrectionEditLogPage, PerformanceCorrectionBatchResult, PerformanceUploadValidation, PerformanceUnitComparisonResponse, PerformanceReportSummaryResponse } from './performanceTypes';

function getPerformanceRequestError(error: unknown): Error {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data.detail;
    if (typeof detail === 'string') return new Error(detail);
  }
  return error instanceof Error ? error : new Error(String(error));
}

function createPerformanceUpload(
  file: File,
  period: string,
  employeeSource?: PerformanceEmployeeSource,
): FormData {
  const form = new FormData();
  form.append('file', file);
  form.append('period', period);
  if (employeeSource !== undefined) {
    form.append('employee_source', employeeSource);
  }
  return form;
}

export async function getPerformanceAnalysis(
  groupBy: PerformanceGroupBy,
  period?: string,
): Promise<PerformanceAnalysisResponse> {
  try {
    const { data } = await api.get<PerformanceAnalysisResponse>(
      '/performance/analysis',
      { params: { group_by: groupBy, period } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceDashboard(
  unitEselonII: string[],
  eselons: string[],
  period?: string,
  unitEselonIII?: string[],
  unitEselonIV?: string[],
  unitAnalysisEselon?: string[],
): Promise<PerformanceDashboardResponse> {
  try {
    const { data } = await api.get<PerformanceDashboardResponse>(
      '/performance/dashboard',
      {
        params: {
          unit_eselon_ii: unitEselonII,
          unit_eselon_iii: unitEselonIII,
          unit_eselon_iv: unitEselonIV,
          unit_eselon: unitAnalysisEselon?.length ? unitAnalysisEselon : undefined,
          eselon: eselons,
          period,
        },
        paramsSerializer: { indexes: null },
      },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceReportSummary(
  unitEselonII: string[],
  eselons: string[],
  period?: string,
  unitEselonIII?: string[],
  unitEselonIV?: string[],
): Promise<PerformanceReportSummaryResponse> {
  try {
    const { data } = await api.get<PerformanceReportSummaryResponse>(
      '/performance/report-summary',
      {
        params: {
          unit_eselon_ii: unitEselonII,
          unit_eselon_iii: unitEselonIII,
          unit_eselon_iv: unitEselonIV,
          eselon: eselons,
          period,
        },
        paramsSerializer: { indexes: null },
      },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function downloadPerformanceReportPptx(
  unitEselonII: string[],
  eselons: string[],
  period?: string,
  unitEselonIII?: string[],
  unitEselonIV?: string[],
): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      '/performance/exports/report-pptx',
      {
        params: {
          unit_eselon_ii: unitEselonII,
          unit_eselon_iii: unitEselonIII,
          unit_eselon_iv: unitEselonIV,
          eselon: eselons,
          period,
        },
        paramsSerializer: { indexes: null },
        responseType: 'blob',
      },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceUnitComparison(
  unitEselonII: string | undefined,
  unitEselonIII: string | undefined,
  unitEselonIV: string | undefined,
  eselons: string[],
  period?: string,
): Promise<PerformanceUnitComparisonResponse> {
  try {
    const { data } = await api.get<PerformanceUnitComparisonResponse>(
      '/performance/units/comparison',
      {
        params: {
          unit_eselon_ii: unitEselonII,
          unit_eselon_iii: unitEselonIII,
          unit_eselon_iv: unitEselonIV,
          eselon: eselons,
          period,
        },
        paramsSerializer: { indexes: null },
      },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function deletePerformanceDatasetPeriod(period: string): Promise<void> {  try {
    await api.delete(`/performance/datasets/${encodeURIComponent(period)}`);
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceInsight(): Promise<PerformanceInsight> {
  try {
    const { data } = await api.get<PerformanceInsight>('/performance/insight');
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function updatePerformanceInsight(content: string): Promise<PerformanceInsight> {
  try {
    const { data } = await api.put<PerformanceInsight>('/performance/insight', { content });
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function downloadPerformanceUnitAnalysis(
  period?: string,
  unitAnalysisEselon?: string[],
): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      '/performance/exports/unit-eselon-ii',
      {
        params: {
          period,
          unit_eselon: unitAnalysisEselon?.length ? unitAnalysisEselon : undefined,
        },
        paramsSerializer: { indexes: null }, responseType: 'blob',
      },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function downloadPerformanceRecordsExcel(
  search: string,
  filters: Record<string, string> = {},
  sortBy: keyof PerformanceRecord = 'nama',
  sortOrder: 'asc' | 'desc' = 'asc',
  period?: string,
): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      '/performance/exports/records',
      {
        params: {
          search,
          filters: JSON.stringify(filters),
          sort_by: sortBy,
          sort_order: sortOrder,
          period,
        },
        paramsSerializer: { indexes: null }, responseType: 'blob',
      },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function wildcardComparePerformanceRecords(
  file: File,
  search: string,
  filters: Record<string, string> = {},
  sortBy: keyof PerformanceRecord = 'nama',
  sortOrder: 'asc' | 'desc' = 'asc',
  period?: string,
): Promise<WildcardCompareResponse> {
  const form = new FormData();
  form.append('file', file);
  form.append('search', search);
  form.append('filters', JSON.stringify(filters));
  form.append('sort_by', sortBy);
  form.append('sort_order', sortOrder);
  if (period) form.append('period', period);
  try {
    const { data } = await api.post<WildcardCompareResponse>(
      '/performance/records/wildcard-compare',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceRecords(
  page: number,
  pageSize: number,
  search: string,
  filters: Record<string, string> = {},
  sortBy: keyof PerformanceRecord = 'nama',
  sortOrder: 'asc' | 'desc' = 'asc',
  period?: string,
): Promise<PerformanceRecordsResponse> {
  try {
    const { data } = await api.get<PerformanceRecordsResponse>(
      '/performance/records',
      {
        params: {
          page,
          page_size: pageSize,
          search,
          filters: JSON.stringify(filters),
          sort_by: sortBy,
          sort_order: sortOrder,
          period,
        },
      },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceRecordFilterOptions(
  period: string,
): Promise<PerformanceRecordFilterOptions> {
  try {
    const { data } = await api.get<PerformanceRecordFilterOptions>(
      '/performance/records/options',
      { params: { period } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceRecordAudit(
  period: string,
  nip: string,
  page = 1,
  pageSize = 50,
): Promise<PerformanceRecordAuditEntry[]> {
  try {
    const { data } = await api.get<{ records: PerformanceRecordAuditEntry[] }>(
      `/performance/records/${encodeURIComponent(nip)}/audit`,
      { params: { period, page, page_size: pageSize } },
    );
    return data.records;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceReferenceEmployee(
  period: string,
  nip: string,
): Promise<PerformanceReferenceEmployee> {
  try {
    const { data } = await api.get<PerformanceReferenceEmployee>(
      `/performance/records/reference/${encodeURIComponent(nip)}`,
      { params: { period } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function createPerformanceRecord(
  request: PerformanceRecordMutationRequest,
): Promise<PerformanceRecordMutationResponse> {
  try {
    const { data } = await api.post<PerformanceRecordMutationResponse>(
      '/performance/records',
      request,
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function updatePerformanceRecord(
  currentNip: string,
  request: PerformanceRecordMutationRequest,
): Promise<PerformanceRecordMutationResponse> {
  try {
    const { data } = await api.put<PerformanceRecordMutationResponse>(
      `/performance/records/${encodeURIComponent(currentNip)}`,
      request,
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function restorePerformancePeriodFormulas(
  period: string,
): Promise<PerformanceFormulaRestoreResult> {
  try {
    const { data } = await api.post<PerformanceFormulaRestoreResult>(
      `/performance/datasets/${encodeURIComponent(period)}/restore-formula`,
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function resyncPerformancePeriodCalculatedFields(
  period: string,
): Promise<PerformanceFormulaRestoreResult> {
  try {
    const { data } = await api.post<PerformanceFormulaRestoreResult>(
      `/performance/datasets/${encodeURIComponent(period)}/resync-calculated`, 
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function updatePerformanceCorrection(
  request: PerformanceCorrectionEditRequest,
): Promise<PerformanceCorrectionEditResult> {
  try {
    const { data } = await api.post<PerformanceCorrectionEditResult>(
      '/performance/corrections/manual',
      request,
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function downloadPerformanceCorrectionBatchTemplate(): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      '/performance/corrections/batch-template',
      { responseType: 'blob' },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function batchUpdatePerformanceCorrections(
  file: File,
  period: string,
): Promise<PerformanceCorrectionBatchResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('period', period);
  try {
    const { data } = await api.post<PerformanceCorrectionBatchResult>(
      '/performance/corrections/batch',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceCorrectionEditLog(
  page: number,
  pageSize: number,
  period?: string,
): Promise<PerformanceCorrectionEditLogPage> {
  try {
    const { data } = await api.get<PerformanceCorrectionEditLogPage>(
      '/performance/corrections/edit-log',
      { params: { page, page_size: pageSize, period } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function undoPerformanceCorrectionEdit(
  logId: number,
): Promise<PerformanceCorrectionEditResult> {
  try {
    const { data } = await api.post<PerformanceCorrectionEditResult>(
      `/performance/corrections/edit-log/${logId}/undo`,
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceEmployeeSources(): Promise<PerformanceEmployeeSourceOption[]> {
  try {
    const { data } = await api.get<{ sources: PerformanceEmployeeSourceOption[] }>(
      '/performance/employee-sources',
    );
    return data.sources;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function validatePerformanceFullData(
  file: File,
  period: string,
  employeeSource: PerformanceEmployeeSource,
): Promise<PerformanceUploadValidation> {
  try {
    const { data } = await api.post<PerformanceUploadValidation>(
      '/performance/full-data/validate',
      createPerformanceUpload(file, period, employeeSource),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function replacePerformanceFullData(
  file: File,
  period: string,
  employeeSource: PerformanceEmployeeSource,
): Promise<PerformanceUploadValidation> {
  try {
    const { data } = await api.post<PerformanceUploadValidation>(
      '/performance/full-data/replace',
      createPerformanceUpload(file, period, employeeSource),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function syncPerformanceCorrections(
  period: string,
  sourceYear: number,
  sourceTw: number,
  conflictResolutions: Record<string, string>,
  conflictAction?: 'accept_all' | 'ignore_all',
): Promise<PerformanceCorrectionSyncResult> {
  try {
    const { data } = await api.post<PerformanceCorrectionSyncResult>(
      '/performance/adjustments/sync',
      {
        conflict_resolutions: conflictResolutions,
        conflict_action: conflictAction ?? null,
      },
      { params: { period, source_year: sourceYear, source_tw: sourceTw } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function getPerformanceCorrectionSourcePeriods(): Promise<PerformanceCorrectionSourceYear[]> {
  try {
    const { data } = await api.get<PerformanceCorrectionSourceYear[]>(
      '/performance/adjustments/source-periods',
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}

export async function checkPerformanceCorrections(
  period: string,
  sourceYear: number,
  sourceTw: number,
): Promise<PerformanceCorrectionSyncPreview> {
  try {
    const { data } = await api.post<PerformanceCorrectionSyncPreview>(
      '/performance/adjustments/check',
      null,
      { params: { period, source_year: sourceYear, source_tw: sourceTw } },
    );
    return data;
  } catch (error) {
    throw getPerformanceRequestError(error);
  }
}
