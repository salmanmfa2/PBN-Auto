import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CandidatePreparationPage from '../../../pages/CandidatePreparationPage';
import type {
  CandidatePreparationCandidate,
  CandidatePreparationWorkspace,
} from '../../../types';

const mocks = vi.hoisted(() => ({
  listCandidatePreparationWorkspaces: vi.fn(),
  createCandidatePreparationWorkspace: vi.fn(),
  updateCandidatePreparationWorkspace: vi.fn(),
  deleteCandidatePreparationWorkspace: vi.fn(),
  listCandidatePreparationCandidates: vi.fn(),
  addCandidatePreparationCandidate: vi.fn(),
  updateCandidatePreparationCandidate: vi.fn(),
  removeCandidatePreparationCandidate: vi.fn(),
  exportCandidatePreparationWorkspace: vi.fn(),
  candidatePreparationTalentFinderApi: {
    getFilterOptions: vi.fn(),
    countEmployees: vi.fn(),
    searchEmployees: vi.fn(),
  },
  showNoAuth: vi.fn(),
  reloadMenuPolicies: vi.fn(),
  sampleWorkspaces: [
    {
      id: 'ws-1',
      workspace_name: 'Pengisian Eselon III Q2',
      target_jabatan: 'Kepala KPPN Jakarta',
      date: '2026-04-01',
      priority: 'high',
      output_style: 'Single',
      created_at: '2026-04-01T08:00:00Z',
      updated_at: '2026-04-01T08:00:00Z',
    },
  ] as CandidatePreparationWorkspace[],
  sampleCandidates: [
    {
      employee_id: 501,
      sort_order: 1,
      consideration: '',
      nip: '198801012010121001',
      nama: 'Budi Santoso',
      eselon_id: 4,
      eselon: 'III.a',
      jabatan: 'Kepala Subbagian Umum',
      unit_eselon_ii: 'Kanwil DKI Jakarta',
      unit_eselon_iii: 'KPPN Jakarta I',
      gol: 'IV/a',
      pangkat: 'Pembina',
      pendidikan: 'S2',
      jurusan: 'Manajemen',
      universitas: 'UI',
      tmt_jabatan: '2023-01-01',
      tanggal_lahir: '1988-01-01',
      riwayat_jabatan: '',
    },
  ] as CandidatePreparationCandidate[],
}));

vi.mock('../../../services/api', () => ({
  listCandidatePreparationWorkspaces: mocks.listCandidatePreparationWorkspaces,
  createCandidatePreparationWorkspace: mocks.createCandidatePreparationWorkspace,
  updateCandidatePreparationWorkspace: mocks.updateCandidatePreparationWorkspace,
  deleteCandidatePreparationWorkspace: mocks.deleteCandidatePreparationWorkspace,
  listCandidatePreparationCandidates: mocks.listCandidatePreparationCandidates,
  addCandidatePreparationCandidate: mocks.addCandidatePreparationCandidate,
  updateCandidatePreparationCandidate: mocks.updateCandidatePreparationCandidate,
  removeCandidatePreparationCandidate: mocks.removeCandidatePreparationCandidate,
  exportCandidatePreparationWorkspace: mocks.exportCandidatePreparationWorkspace,
  candidatePreparationTalentFinderApi: mocks.candidatePreparationTalentFinderApi,
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    policies: [],
    isLoading: false,
    error: null,
    canView: () => true,
    canEdit: () => true,
    showNoAuth: mocks.showNoAuth,
    reload: mocks.reloadMenuPolicies,
  }),
}));

vi.mock('../../../hooks/useViewport', () => ({
  useViewport: () => ({ isMobile: false, isTablet: false }),
}));

vi.mock('../../../components/MutationTalentFinder', () => ({
  default: () => <div>Talent Finder Mock</div>,
}));

describe('CandidatePreparationPage smoke tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCandidatePreparationWorkspaces.mockResolvedValue(mocks.sampleWorkspaces);
    mocks.listCandidatePreparationCandidates.mockResolvedValue(mocks.sampleCandidates);
  });

  it('loads workspace and candidates, opens create-workspace modal, and edits candidate staging data', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CandidatePreparationPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Penyusunan Kandidat' })).toBeInTheDocument();
    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Workspace Baru' }));
    expect(await screen.findByText('Workspace Name')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Atur Data & Pertimbangan' }));
    expect(await screen.findByText('Tahap Data & Pertimbangan Kandidat')).toBeInTheDocument();
  });
});
