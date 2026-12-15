import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MutationAnalysisPage from '../../../pages/MutationAnalysisPage';
import type { MutationWorkspace } from '../../../types';

const mocks = vi.hoisted(() => ({
  listMutationWorkspaces: vi.fn(),
  createMutationWorkspace: vi.fn(),
  updateMutationWorkspace: vi.fn(),
  deleteMutationWorkspace: vi.fn(),
  reset: vi.fn(),
  upload: vi.fn(),
  applyAutoClean: vi.fn(),
  restoreWorkspaceRun: vi.fn(),
  analyzeMutationWorkspace: vi.fn(),
  saveMutationWorkspaceCategories: vi.fn(),
  sampleWorkspaces: [
    {
      id: 'ws-1',
      title: 'Mutasi Periode I 2026',
      eselon_choice: 'Administrator',
      tmt: '2026-04-01',
      description: 'Batch triwulan I',
      status: 'Aktif',
      dataset_id: null,
      created_at: '2026-04-01T08:00:00Z',
    },
    {
      id: 'ws-2',
      title: 'Mutasi Pengawas',
      eselon_choice: 'Pengawas',
      tmt: '2026-04-05',
      description: 'Eselon IV',
      status: 'Aktif',
      dataset_id: null,
      created_at: '2026-04-05T08:00:00Z',
    },
  ] as MutationWorkspace[],
}));

vi.mock('../../../services/api', () => ({
  listMutationWorkspaces: (...args: unknown[]) => mocks.listMutationWorkspaces(...args),
  createMutationWorkspace: (...args: unknown[]) => mocks.createMutationWorkspace(...args),
  updateMutationWorkspace: (...args: unknown[]) => mocks.updateMutationWorkspace(...args),
  deleteMutationWorkspace: (...args: unknown[]) => mocks.deleteMutationWorkspace(...args),
}));

vi.mock('../../../hooks/useDataset', () => ({
  useDataset: () => ({
    status: 'idle',
    preview: null,
    error: null,
    activeAutoCleanMode: null,
    reset: mocks.reset,
    upload: mocks.upload,
    applyAutoClean: mocks.applyAutoClean,
    restoreWorkspaceRun: mocks.restoreWorkspaceRun,
    analyzeMutationWorkspace: mocks.analyzeMutationWorkspace,
    saveMutationWorkspaceCategories: mocks.saveMutationWorkspaceCategories,
  }),
}));

vi.mock('../../../components/MutationTalentFinder', () => ({
  default: () => <div>Talent Finder Mock</div>,
}));

describe('MutationAnalysisPage smoke tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listMutationWorkspaces.mockResolvedValue(mocks.sampleWorkspaces);
  });

  it('walks through eselon selection, workspace list/modal, draft view, and workspace tabs', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <MutationAnalysisPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Analisis Mutasi/Promosi' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Administrator/i }));

    expect(await screen.findByRole('heading', { name: 'Workspace Administrator' })).toBeInTheDocument();
    expect(await screen.findByText('Mutasi Periode I 2026')).toBeInTheDocument();
    expect(screen.queryByText('Mutasi Pengawas')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Add new workspace' }));
    expect(await screen.findByRole('heading', { name: 'Tambah workspace' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Tambah workspace' })).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Mutasi Periode I 2026' }));
    expect(await screen.findByRole('heading', { name: 'Workspace Draft' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Talent Finder' }));
    expect(await screen.findByText('Talent Finder Mock')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Overview' }));
    expect(await screen.findByText('On development')).toBeInTheDocument();
  });
});
