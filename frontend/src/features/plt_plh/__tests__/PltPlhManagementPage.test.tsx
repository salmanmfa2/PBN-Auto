import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PltPlhManagementPage from '../../../pages/PltPlhManagementPage';
import type { PltPlhMonitoringRecord } from '../../../types';

const mocks = vi.hoisted(() => ({
  getPltPlhRecords: vi.fn(),
  searchPltPlhEmployees: vi.fn(),
  createPltPlhRecord: vi.fn(),
  updatePltPlhRecord: vi.fn(),
  setPltPlhRecordActive: vi.fn(),
  deletePltPlhRecord: vi.fn(),
  downloadPltPlhRecords: vi.fn(),
  showNoAuth: vi.fn(),
  reloadMenuPolicies: vi.fn(),
  sampleRecords: [
    {
      id: 1,
      jabatan_kosong: 'Kepala KPPN Medan',
      pejabat_pengganti: 'Andi Wijaya',
      pejabat_pengganti_nip: '198505052009011002',
      jabatan_definitif_pengganti: 'Kepala Bidang PPA I',
      nomor_surat: 'PRIN-10/PB/2026',
      tmt: '2026-01-15',
      masa_kerja_tahun: 0,
      masa_kerja_bulan: 5,
      masa_kerja: '5 bln',
      status: 'Mendekati 6 Bulan',
      is_active: true,
      created_at: '2026-01-15T08:00:00Z',
      updated_at: '2026-01-15T08:00:00Z',
    },
    {
      id: 2,
      jabatan_kosong: 'Kepala Seksi Pencairan Dana',
      pejabat_pengganti: 'Siti Rahma',
      pejabat_pengganti_nip: '199002022014022001',
      jabatan_definitif_pengganti: 'Kepala Seksi Bank',
      nomor_surat: 'PRIN-11/PB/2026',
      tmt: '2026-03-01',
      masa_kerja_tahun: 0,
      masa_kerja_bulan: 2,
      masa_kerja: '2 bln',
      status: 'Aktif',
      is_active: true,
      created_at: '2026-03-01T08:00:00Z',
      updated_at: '2026-03-01T08:00:00Z',
    },
  ] as PltPlhMonitoringRecord[],
}));

vi.mock('../../../services/api', () => ({
  getPltPlhRecords: (...args: unknown[]) => mocks.getPltPlhRecords(...args),
  searchPltPlhEmployees: (...args: unknown[]) => mocks.searchPltPlhEmployees(...args),
  createPltPlhRecord: (...args: unknown[]) => mocks.createPltPlhRecord(...args),
  updatePltPlhRecord: (...args: unknown[]) => mocks.updatePltPlhRecord(...args),
  setPltPlhRecordActive: (...args: unknown[]) => mocks.setPltPlhRecordActive(...args),
  deletePltPlhRecord: (...args: unknown[]) => mocks.deletePltPlhRecord(...args),
  downloadPltPlhRecords: (...args: unknown[]) => mocks.downloadPltPlhRecords(...args),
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
  useViewport: () => ({ isMobile: false }),
}));

describe('PltPlhManagementPage smoke tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPltPlhRecords.mockResolvedValue(mocks.sampleRecords);
    mocks.downloadPltPlhRecords.mockResolvedValue(undefined);
  });

  it('loads monitoring records, filters by status/search, opens add modal, and exports Excel', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PltPlhManagementPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Manajemen Plt./Plh.')).toBeInTheDocument();
    expect(await screen.findByText('Perlu Perhatian (1 penugasan)')).toBeInTheDocument();
    expect(screen.getByText('Kepala KPPN Medan', { selector: 'td' })).toBeInTheDocument();
    expect(screen.getByText('Kepala Seksi Pencairan Dana', { selector: 'td' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /^Aktif\d+$/i }));
    expect(screen.queryByText('Kepala KPPN Medan', { selector: 'td' })).not.toBeInTheDocument();
    expect(screen.getByText('Kepala Seksi Pencairan Dana', { selector: 'td' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tambah Monitoring' }));
    expect(await screen.findByText('Tambah Monitoring Plt./Plh.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tutup form' }));
    await waitFor(() => {
      expect(screen.queryByText('Tambah Monitoring Plt./Plh.')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Export Excel' }));
    await waitFor(() => {
      expect(mocks.downloadPltPlhRecords).toHaveBeenCalledTimes(1);
    });
  });
});
