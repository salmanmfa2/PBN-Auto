import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PelantikanAgendaPage from '../../../pages/PelantikanAgendaPage';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type { PelantikanAgendaDetail } from '../../../types';

const envMock = vi.hoisted(() => ({
  canEdit: true,
  isMobile: false,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      user: 'operator',
      name: 'Operator Pelantikan',
      auth_level: 3,
      is_active: true,
      created_at: '2026-01-01',
    },
    logout: vi.fn(),
  }),
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    canEdit: () => envMock.canEdit,
  }),
}));

vi.mock('../../../hooks/useViewport', () => ({
  useViewport: () => ({ isMobile: envMock.isMobile }),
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

const detailFixture: PelantikanAgendaDetail = {
  id: 'agenda-1',
  tanggal_pelantikan: '2026-10-15T00:00:00+07:00',
  hari_pelantikan: 'Kamis',
  nd_undangan_pelantikan: 'ND-200/PB/2026',
  tanggal_nd_undangan_pelantikan: '2026-10-01T00:00:00+07:00',
  jam_pelantikan: '09:00',
  dresscode: 'Wastra Nusantara',
  level_jabatan: 'Administrator',
  status: 'ready',
  workflow_mode: 'all_sheets',
  import_strategy: 'all_sheets',
  uploaded_filename: 'mutasi_oktober.xlsx',
  uploaded_sheet: 'Semua sheet',
  last_generated_at: null,
  created_at: '2026-09-25T00:00:00Z',
  updated_at: '2026-09-25T00:00:00Z',
  people: [
    {
      id: 1,
      row_number: 1,
      source_no: '1',
      source_sheet: 'Mutasi',
      source_row_number: 4,
      source_nama_nip: 'Budi Santoso / 19900101',
      source_jabatan_saat_ini: 'Pelaksana',
      source_usul_jabatan_baru: 'Kasi A',
      nip: '19900101',
      nama: 'Budi Santoso',
      jabatan: 'Analis Anggaran',
      unit_eselon_ii: 'Direktorat PA',
      unit_kerja_id: 1,
      unit_city: 'Jakarta',
      eselon: 'III',
      lookup_status: 'matched',
      selected: true,
      modality: 'daring',
    },
    {
      id: 2,
      row_number: 2,
      source_no: '2',
      source_sheet: 'Promosi',
      source_row_number: 5,
      source_nama_nip: 'Budi Dup / 19900101',
      source_jabatan_saat_ini: 'Pelaksana',
      source_usul_jabatan_baru: 'Kasi B',
      nip: '19900101',
      nama: 'Budi Dup',
      jabatan: 'Analis Anggaran',
      unit_eselon_ii: 'Direktorat PA',
      unit_kerja_id: 1,
      unit_city: 'Jakarta',
      eselon: 'III',
      lookup_status: 'duplicate',
      selected: false,
      modality: null,
    },
    {
      id: 3,
      row_number: 3,
      source_no: 'Pendamping I',
      source_sheet: 'Promosi',
      source_row_number: 6,
      source_nama_nip: 'Siti Aminah / 19850505',
      source_jabatan_saat_ini: 'Kabid',
      source_usul_jabatan_baru: 'Kabid',
      nip: '19850505',
      nama: 'Siti Aminah',
      jabatan: 'Kabid',
      unit_eselon_ii: 'Kanwil Jabar',
      unit_kerja_id: 2,
      unit_city: 'Bandung',
      eselon: 'III',
      lookup_status: 'matched',
      selected: false,
      modality: null,
    },
    {
      id: 4,
      row_number: 4,
      source_no: '4',
      source_sheet: 'Mutasi',
      source_row_number: 7,
      source_nama_nip: 'Citra Dewi / 19920202',
      source_jabatan_saat_ini: 'Pelaksana',
      source_usul_jabatan_baru: 'Kasubbag',
      nip: '19920202',
      nama: 'Citra Dewi',
      jabatan: 'Pelaksana',
      unit_eselon_ii: 'Kanwil Jatim',
      unit_kerja_id: 3,
      unit_city: 'Surabaya',
      eselon: 'IV',
      lookup_status: 'matched',
      selected: false,
      modality: null,
    },
  ],
};

function renderDetailRoute() {
  return render(
    <MemoryRouter initialEntries={['/undangan-pelantikan/agenda-1']}>
      <Routes>
        <Route path="/undangan-pelantikan" element={<div>History Route</div>} />
        <Route path="/undangan-pelantikan/:agendaId" element={<PelantikanAgendaPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PelantikanDetailWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    envMock.canEdit = true;
    envMock.isMobile = false;
  });

  it('edits and saves agenda details while locking workbook upload during edit mode', async () => {
    const updatedAgenda = { ...detailFixture, dresscode: 'PSL Lengkap' };
    vi.mocked(pelantikanApi.getPelantikanAgenda)
      .mockResolvedValueOnce(detailFixture)
      .mockResolvedValueOnce(updatedAgenda);
    vi.mocked(pelantikanApi.updatePelantikanAgenda).mockResolvedValue(updatedAgenda);

    const user = userEvent.setup();
    renderDetailRoute();

    expect(await screen.findByText('ND-200/PB/2026')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit detail agenda' }));
    expect(screen.getByLabelText('Pilih workbook Excel')).toBeDisabled();

    await user.selectOptions(screen.getByLabelText('Dresscode'), 'PSL Lengkap');
    await user.click(screen.getByRole('button', { name: 'Simpan detail agenda' }));

    await waitFor(() => expect(pelantikanApi.updatePelantikanAgenda).toHaveBeenCalledWith(
      'agenda-1',
      expect.objectContaining({ dresscode: 'PSL Lengkap' }),
    ));
    expect(screen.getByRole('status')).toHaveTextContent('Detail agenda berhasil disimpan.');
  });

  it('inspects workbook sheets and uploads selected sheets with strategy', async () => {
    vi.mocked(pelantikanApi.getPelantikanAgenda)
      .mockResolvedValueOnce(detailFixture)
      .mockResolvedValueOnce(detailFixture);
    vi.mocked(pelantikanApi.updatePelantikanAgenda).mockResolvedValue(detailFixture);
    vi.mocked(pelantikanApi.listPelantikanWorkbookSheets).mockResolvedValue(['Mutasi', 'Promosi']);
    vi.mocked(pelantikanApi.uploadPelantikanExcelWithStrategy).mockResolvedValue({
      selected_sheet: 'Mutasi',
      row_count: 4,
      people: detailFixture.people,
      processed_sheets: ['Mutasi'],
      skipped_sheets: ['Info'],
      duplicate_count: 1,
    });

    const user = userEvent.setup();
    renderDetailRoute();

    expect(await screen.findByText('ND-200/PB/2026')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Cara memproses sheet'), 'selected_sheets');
    const file = new File(['xlsx'], 'mutasi_baru.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    await user.upload(screen.getByLabelText('Pilih workbook Excel'), file);

    expect(await screen.findByText('Mutasi')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Mutasi' }));
    await user.click(screen.getByRole('button', { name: 'Gabungkan sheet pilihan' }));

    await waitFor(() => expect(pelantikanApi.uploadPelantikanExcelWithStrategy).toHaveBeenCalledWith(
      'agenda-1',
      file,
      'selected_sheets',
      ['Mutasi'],
    ));
    expect(screen.getByRole('status')).toHaveTextContent(
      '4 baris pegawai dari 1 sheet roster diproses (Mutasi).',
    );
  });

  it('filters roster, toggles Lite View, enforces duplicate-NIP guard, and saves selections', async () => {
    vi.mocked(pelantikanApi.getPelantikanAgenda).mockResolvedValue(detailFixture);
    vi.mocked(pelantikanApi.savePelantikanPeople).mockResolvedValue({
      ...detailFixture,
      people: detailFixture.people.map((person) => (
        person.id === 4 ? { ...person, selected: true, modality: 'luring' } : person
      )),
    });
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const user = userEvent.setup();
    renderDetailRoute();

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Pilih Siti Aminah' })).toBeDisabled();

    // Duplicate NIP selection triggers alert and stays unchecked
    await user.click(screen.getByRole('checkbox', { name: 'Pilih Budi Dup' }));
    expect(alertSpy).toHaveBeenCalledWith(
      'NIP yang sama sudah dipilih pada baris lain. Pilih salah satu baris saja.',
    );
    expect(screen.getByRole('checkbox', { name: 'Pilih Budi Dup' })).not.toBeChecked();

    // Select Citra Dewi and switch modality to Luring, then save
    await user.click(screen.getByRole('checkbox', { name: 'Pilih Citra Dewi' }));
    await user.click(
      screen.getByRole('switch', { name: /Modus pelantikan Citra Dewi: Daring/i }),
    );
    expect(screen.getByText('Ada pilihan belum disimpan')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simpan pilihan' }));
    await waitFor(() => expect(pelantikanApi.savePelantikanPeople).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('status')).toHaveTextContent('Pilihan pegawai berhasil disimpan.');

    // Filter by Pendamping
    await user.selectOptions(screen.getByLabelText('Filter pencocokan'), 'pendamping');
    expect(screen.getByText('Pendamping — dikecualikan')).toBeInTheDocument();
    expect(screen.queryByText('Budi Santoso')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter pencocokan'), 'all');

    // Toggle Lite View hides database/source sheet columns
    expect(screen.getByRole('columnheader', { name: /NIP database/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Lite View/i }));
    expect(screen.queryByRole('columnheader', { name: /NIP database/i })).not.toBeInTheDocument();
  });

  it('renders mobile cards and disables mutations for read-only users', async () => {
    envMock.isMobile = true;
    envMock.canEdit = false;
    vi.mocked(pelantikanApi.getPelantikanAgenda).mockResolvedValue(detailFixture);

    renderDetailRoute();

    expect(await screen.findByText('4 peserta')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Pilih Citra Dewi' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Edit detail agenda' })).not.toBeInTheDocument();
    expect(within(document.body).getByRole('button', { name: 'Pratinjau dokumen' })).toBeEnabled();
  });
});
