import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PelantikanAgendaPage from '../../../pages/PelantikanAgendaPage';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type { PelantikanAgenda, PelantikanAgendaSummary } from '../../../types';

const authMock = vi.hoisted(() => ({
  user: {
    user: 'operator',
    name: 'Operator Pelantikan',
    auth_level: 3 as 1 | 2 | 3 | 4 | 5,
    is_active: true,
    created_at: '2026-01-01',
  } as {
    user: string;
    name: string;
    auth_level: 1 | 2 | 3 | 4 | 5;
    is_active: boolean;
    created_at: string;
  } | null,
  canEdit: true,
  logout: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: authMock.user,
    logout: authMock.logout,
  }),
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    canEdit: () => authMock.canEdit,
  }),
}));

vi.mock('../../../hooks/useViewport', () => ({
  useViewport: () => ({ isMobile: false }),
}));

vi.mock('../../../services/api/pelantikan', () => ({
  listPelantikanAgendas: vi.fn(),
  createPelantikanAgenda: vi.fn(),
  getPelantikanAgenda: vi.fn(),
  updatePelantikanAgenda: vi.fn(),
  deletePelantikanAgenda: vi.fn(),
  listPelantikanWorkbookSheets: vi.fn(),
  uploadPelantikanExcelWithStrategy: vi.fn(),
  savePelantikanPeople: vi.fn(),
  generateSelectedPelantikanDocuments: vi.fn(),
  generatePelantikanAppendix: vi.fn(),
  exportPelantikanMonitoring: vi.fn(),
  downloadPelantikanDocuments: vi.fn(),
  downloadPelantikanAppendix: vi.fn(),
  downloadPelantikanMonitoring: vi.fn(),
}));

function renderHistoryRoute() {
  return render(
    <MemoryRouter initialEntries={['/undangan-pelantikan']}>
      <Routes>
        <Route path="/undangan-pelantikan" element={<PelantikanAgendaPage />} />
        <Route
          path="/undangan-pelantikan/:agendaId"
          element={<div>Detail Route Target</div>}
        />
        <Route path="/login" element={<div>Login Page Target</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

const sampleAgendaSummary: PelantikanAgendaSummary = {
  id: 'agenda-101',
  tanggal_pelantikan: '2099-12-31T00:00:00+07:00',
  hari_pelantikan: 'Kamis',
  nd_undangan_pelantikan: 'ND-101/PB/2026',
  tanggal_nd_undangan_pelantikan: '2026-08-15T00:00:00+07:00',
  jam_pelantikan: '10:00',
  dresscode: 'Wastra Nusantara',
  level_jabatan: 'Administrator',
  status: 'ready',
  workflow_mode: 'all_sheets',
  import_strategy: 'all_sheets',
  uploaded_filename: 'roster.xlsx',
  uploaded_sheet: 'Semua sheet',
  last_generated_at: null,
  created_at: '2026-08-10T00:00:00Z',
  updated_at: '2026-08-10T00:00:00Z',
  people_count: 10,
  selected_count: 6,
};

describe('PelantikanAgendaPage history view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.user = {
      user: 'operator',
      name: 'Operator Pelantikan',
      auth_level: 3,
      is_active: true,
      created_at: '2026-01-01',
    };
    authMock.canEdit = true;
  });

  it('shows unauthenticated guard state when user is absent', async () => {
    authMock.user = null;
    vi.mocked(pelantikanApi.listPelantikanAgendas).mockResolvedValue([]);

    const user = userEvent.setup();
    renderHistoryRoute();

    expect(screen.getByRole('heading', { name: 'Masuk diperlukan' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Masuk dengan akun' }));
    await waitFor(() => expect(screen.getByText('Login Page Target')).toBeInTheDocument());
  });

  it('renders empty state and creates a new agenda with custom dresscode', async () => {
    vi.mocked(pelantikanApi.listPelantikanAgendas).mockResolvedValue([]);
    const created: PelantikanAgenda = {
      ...sampleAgendaSummary,
      id: 'agenda-new',
      dresscode: 'Batik Korpri',
    };
    vi.mocked(pelantikanApi.createPelantikanAgenda).mockResolvedValue(created);

    const user = userEvent.setup();
    renderHistoryRoute();

    expect(await screen.findByText('Belum ada agenda pelantikan yang dibuat.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Buat agenda pertama' }));

    const dialog = screen.getByRole('dialog', { name: 'Buat Agenda Pelantikan' });
    await user.type(within(dialog).getByLabelText('Tanggal pelantikan'), '2026-10-01');
    await user.type(within(dialog).getByLabelText('Nomor ND undangan pelantikan'), 'ND-NEW/PB/2026');
    await user.type(within(dialog).getByLabelText('Tanggal ND undangan'), '2026-09-20');
    await user.selectOptions(within(dialog).getByLabelText('Level jabatan'), 'Tinggi Pratama');
    await user.selectOptions(within(dialog).getByLabelText('Dresscode'), 'other');
    await user.type(within(dialog).getByLabelText('Dresscode lainnya'), 'Batik Korpri');

    await user.click(within(dialog).getByRole('button', { name: 'Buat agenda' }));

    await waitFor(() => expect(pelantikanApi.createPelantikanAgenda).toHaveBeenCalledWith(
      expect.objectContaining({
        tanggal_pelantikan: '2026-10-01',
        nd_undangan_pelantikan: 'ND-NEW/PB/2026',
        tanggal_nd_undangan_pelantikan: '2026-09-20',
        level_jabatan: 'Tinggi Pratama',
        dresscode: 'Batik Korpri',
      }),
      'all_sheets',
    ));
    expect(await screen.findByText('Detail Route Target')).toBeInTheDocument();
  });

  it('lists history cards, deletes after confirmation, and respects read-only permissions', async () => {
    vi.mocked(pelantikanApi.listPelantikanAgendas).mockResolvedValue([sampleAgendaSummary]);
    vi.mocked(pelantikanApi.deletePelantikanAgenda).mockResolvedValue(undefined);
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    const user = userEvent.setup();
    const { unmount } = renderHistoryRoute();

    expect(await screen.findByText('ND-101/PB/2026')).toBeInTheDocument();
    expect(screen.getByText('Siap diproses')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hapus agenda ND-101/PB/2026' }));
    expect(confirmSpy).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText('ND-101/PB/2026')).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Agenda berhasil dihapus dari riwayat.');

    unmount();
    authMock.canEdit = false;
    vi.mocked(pelantikanApi.listPelantikanAgendas).mockResolvedValue([sampleAgendaSummary]);
    renderHistoryRoute();

    expect(await screen.findByText('ND-101/PB/2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Buat agenda' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Hapus agenda ND-101/PB/2026' }),
    ).not.toBeInTheDocument();
  });
});
