import axios from 'axios';
import { api, BASE_URL } from './client';
import { getStoredDatasets } from './cleaning';
import { getPltPlhNotifications, getPltPlhRecords } from './pltPlh';
import type { ChatMessage, ChatResponse, PdfSummaryResponse } from '../../types';

export function getSnakeGameUrl(): string {
  return new URL('/games/snake', BASE_URL).toString();
}

export async function sendChatMessage(messages: ChatMessage[]): Promise<ChatResponse> {
  try {
    const { data } = await api.post<ChatResponse>('/chat', { messages });
    return data;
  } catch (error) {
    if (axios.isAxiosError<{ detail?: string }>(error) && error.response) {
      throw new Error(error.response.data.detail ?? error.message);
    }
    throw error;
  }
}

export async function summarizePdf(
  file: File,
  instruction: string,
): Promise<PdfSummaryResponse> {
  const form = new FormData();
  form.append('file', file);
  form.append('instruction', instruction);
  try {
    const { data } = await api.post<PdfSummaryResponse>(
      '/pdf-summary/summarize',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  } catch (error) {
    if (axios.isAxiosError<{ detail?: string }>(error) && error.response) {
      throw new Error(error.response.data.detail ?? error.message);
    }
    throw error;
  }
}

export type ApiDiagnostic = {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
};

type OpenApiDocument = {
  paths?: Record<string, Record<string, unknown>>;
};

function hasRoutes(
  document: OpenApiDocument,
  routes: Array<{ path: string; method: string }>,
): boolean {
  return routes.every(({ path, method }) =>
    Object.keys(document.paths?.[path] ?? {}).some((key) => key.toLowerCase() === method),
  );
}

function diagnostic(
  id: string,
  label: string,
  passed: boolean,
  detail: string,
): ApiDiagnostic {
  return { id, label, passed, detail };
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function runApiDiagnostics(): Promise<ApiDiagnostic[]> {
  const [healthResult, openApiResult, datasetsResult, pltPlhResult] = await Promise.allSettled([
    api.get<{ status: string }>('/health', { timeout: 10_000 }),
    api.get<OpenApiDocument>('/openapi.json', { timeout: 10_000 }),
    getStoredDatasets(),
    Promise.all([getPltPlhRecords(), getPltPlhNotifications()]),
  ]);

  const diagnostics: ApiDiagnostic[] = [];

  if (healthResult.status === 'fulfilled' && healthResult.value.data.status === 'ok') {
    diagnostics.push(diagnostic('api', 'Koneksi API', true, 'API merespons normal.'));
  } else {
    diagnostics.push(diagnostic(
      'api',
      'Koneksi API',
      false,
      healthResult.status === 'rejected'
        ? describeError(healthResult.reason)
        : `Status API tidak sesuai: ${healthResult.value.data.status || 'kosong'}.`,
    ));
  }

  if (openApiResult.status === 'rejected') {
    const error = describeError(openApiResult.reason);
    diagnostics.push(
      diagnostic('cleaning', 'PBN Analytics · Cleaning', false, error),
      diagnostic('dataset', 'PBN Analytics · Dataset & Export', false, error),
      diagnostic('insights', 'Insight Hub', false, error),
      diagnostic('insights-beta', 'Insight Hub', false, error),
      diagnostic('plt-plh', 'Manajemen Plt./Plh.', false, error),
      diagnostic('pelantikan', 'Undangan Pelantikan', false, error),
      diagnostic('feedback', 'Feedback', false, error),
    );
    return diagnostics;
  }

  const openApi = openApiResult.value.data;
  const routeGroups = [
    {
      id: 'cleaning',
      label: 'PBN Analytics · Cleaning',
      routes: [
        { path: '/upload', method: 'post' },
        { path: '/clean/recommend-method/{dataset_id}', method: 'get' },
        { path: '/clean/remove-columns', method: 'post' },
        { path: '/clean/rename-columns', method: 'post' },
        { path: '/clean/remove-duplicates', method: 'post' },
        { path: '/clean/delete-rows', method: 'post' },
        { path: '/clean/use-first-row-as-header', method: 'post' },
        { path: '/clean/apply-auto-clean', method: 'post' },
        { path: '/clean/history/{dataset_id}', method: 'get' },
      ],
    },
    {
      id: 'dataset',
      label: 'PBN Analytics · Dataset & Export',
      routes: [
        { path: '/dataset/{dataset_id}', method: 'get' },
        { path: '/export/powerpoint/baperjakat/{dataset_id}', method: 'post' },
        { path: '/export/csv/{dataset_id}', method: 'get' },
        { path: '/export/csv/{dataset_id}', method: 'post' },
        { path: '/export/excel/{dataset_id}', method: 'get' },
        { path: '/export/excel/{dataset_id}', method: 'post' },
        { path: '/export/powerpoint/{dataset_id}', method: 'get' },
        { path: '/export/powerpoint/{dataset_id}', method: 'post' },
        { path: '/export/powerpoint/merge', method: 'post' },
        { path: '/stored-datasets', method: 'get' },
      ],
    },
    {
      id: 'insights',
      label: 'Insight Hub',
      routes: [
        { path: '/insights/pbn/dashboard/{dataset_id}', method: 'post' },
        { path: '/insights/pbn/dashboard/{dataset_id}/people', method: 'post' },
      ],
    },
    {
      id: 'insights-beta',
      label: 'Insight Hub',
      routes: [
        { path: '/insights/pbn/database/dashboard', method: 'post' },
        { path: '/insights/pbn/database/dashboard/people', method: 'post' },
        { path: '/insights/pbn/database/dashboard/retirement-people', method: 'post' },
        { path: '/insights/pbn/database/dashboard/rotation-people', method: 'post' },
        { path: '/insights/pbn/database/dashboard/abk-map', method: 'post' },
        { path: '/admin/pbnopen-data-source/validate', method: 'post' },
        { path: '/admin/pbnopen-data-source/replace', method: 'post' },
        { path: '/admin/pbnopen-data-source/status', method: 'get' },
      ],
    },
    {
      id: 'plt-plh',
      label: 'Manajemen Plt./Plh.',
      routes: [
        { path: '/plt-plh/records', method: 'get' },
        { path: '/plt-plh/notifications', method: 'get' },
        { path: '/plt-plh/records/export', method: 'get' },
        { path: '/plt-plh/records', method: 'post' },
        { path: '/plt-plh/records/{record_id}', method: 'put' },
        { path: '/plt-plh/records/{record_id}/active', method: 'patch' },
        { path: '/plt-plh/records/{record_id}', method: 'delete' },
      ],
    },
    {
      id: 'pelantikan',
      label: 'Undangan Pelantikan',
      routes: [
        { path: '/undangan-pelantikan/agendas', method: 'get' },
        { path: '/undangan-pelantikan/agendas', method: 'post' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}', method: 'get' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}', method: 'put' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}', method: 'delete' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}/upload', method: 'post' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}/upload-sheets', method: 'post' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}/upload-all-sheets', method: 'post' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}/sheets', method: 'post' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}/people', method: 'put' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}/generate', method: 'post' },
        { path: '/undangan-pelantikan/agendas/{agenda_id}/generate-selected', method: 'post' },
      ],
    },
    {
      id: 'feedback',
      label: 'Feedback',
      routes: [
        { path: '/feedback', method: 'post' },
        { path: '/feedback', method: 'get' },
        { path: '/feedback', method: 'delete' },
        { path: '/feedback/{feedback_id}', method: 'delete' },
      ],
    },
    {
      id: 'games',
      label: 'Mini Game · Snake',
      routes: [{ path: '/games/snake', method: 'get' }],
    },
  ];

  diagnostics.push(...routeGroups.map(({ id, label, routes }) => {
    const passed = hasRoutes(openApi, routes);
    return diagnostic(
      id,
      label,
      passed,
      passed ? `${routes.length} endpoint tersedia.` : 'Ada endpoint yang belum terdaftar.',
    );
  }));

  diagnostics.push(
    datasetsResult.status === 'fulfilled'
      ? diagnostic('stored-data', 'Database · Riwayat Dataset', true, `${datasetsResult.value.length} riwayat berhasil dimuat.`)
      : diagnostic('stored-data', 'Database · Riwayat Dataset', false, describeError(datasetsResult.reason)),
    pltPlhResult.status === 'fulfilled'
      ? diagnostic('plt-plh-data', 'Database · Data Plt./Plh.', true, 'Data monitoring berhasil dimuat.')
      : diagnostic('plt-plh-data', 'Database · Data Plt./Plh.', false, describeError(pltPlhResult.reason)),
  );

  return diagnostics;
}
