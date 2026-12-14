import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PelantikanAgendaPage from '../../../pages/PelantikanAgendaPage';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type { PelantikanAgendaDetail } from '../../../types';

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      user: 'operator',
      name: 'Operator',
      auth_level: 3,
      is_active: true,
      created_at: '2026-01-01',
    },
    logout: vi.fn(),
  }),
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    canEdit: () => true,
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

const isolatedAgenda: PelantikanAgendaDetail = {
  id: 'agenda-doc-1',
  tanggal_pelantikan: '2026-11-10',
  hari_pelantikan: 'Selasa',
  nd_undangan_pelantikan: 'ND-300/PB/2026',
  tanggal_nd_undangan_pelantikan: '2026-11-01',
  jam_pelantikan: '09:00',
  dresscode: 'Wastra Nusantara',
  level_jabatan: 'Administrator',
  status: 'ready',
  workflow_mode: 'all_sheets',
  import_strategy: 'isolated_sheets',
  uploaded_filename: 'roster.xlsx',
  uploaded_sheet: 'Semua sheet',
  last_generated_at: null,
  created_at: '2026-10-25T00:00:00Z',
  updated_at: '2026-10-25T00:00:00Z',
  people: [
    {
      id: 11,
      row_number: 1,
      source_no: '1',
      source_sheet: 'Mutasi',
      source_row_number: 4,
      source_nama_nip: 'Adi / 1990',
      source_jabatan_saat_ini: 'Pelaksana',
      source_usul_jabatan_baru: 'Kasi',
      nip: '1990',
      nama: 'Adi',
      jabatan: 'Analis',
      unit_eselon_ii: 'Direktorat Sistem Informasi',
      unit_kerja_id: 1,
      unit_city: 'Jakarta',
      eselon: 'III',
      lookup_status: 'matched',
      selected: true,
      modality: 'daring',
    },
    {
      id: 12,
      row_number: 2,
      source_no: '2',
      source_sheet: 'Promosi',
      source_row_number: 5,
      source_nama_nip: 'Bima / 1991',
      source_jabatan_saat_ini: 'Pelaksana',
      source_usul_jabatan_baru: 'Kasi',
      nip: '1991',
      nama: 'Bima',
      jabatan: 'Analis',
      unit_eselon_ii: 'Direktorat Sistem Informasi',
      unit_kerja_id: 1,
      unit_city: 'Jakarta',
      eselon: 'III',
      lookup_status: 'matched',
      selected: true,
      modality: 'luring',
    },
  ],
};

function renderPreviewRoute() {
  return render(
    <MemoryRouter initialEntries={['/undangan-pelantikan/agenda-doc-1']}>
      <Routes>
        <Route path="/undangan-pelantikan/:agendaId" element={<PelantikanAgendaPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('DocumentPreviewModal integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('groups isolated sheets separately, supports exclusion checkboxes, and triggers DOCX/appendix/monitoring downloads', async () => {
    const docxBlob = new Blob(['docx'], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const appendixBlob = new Blob(['appendix']);
    const monitoringBlob = new Blob(['xlsx']);

    vi.mocked(pelantikanApi.getPelantikanAgenda).mockResolvedValue(isolatedAgenda);
    vi.mocked(pelantikanApi.generateSelectedPelantikanDocuments).mockResolvedValue(docxBlob);
    vi.mocked(pelantikanApi.generatePelantikanAppendix).mockResolvedValue(appendixBlob);
    vi.mocked(pelantikanApi.exportPelantikanMonitoring).mockResolvedValue(monitoringBlob);

    const user = userEvent.setup();
    renderPreviewRoute();

    expect(await screen.findByText('Adi')).toBeInTheDocument();

    // Export monitoring directly from roster toolbar
    await user.click(screen.getByRole('button', { name: 'Unduh monitoring pelantikan Excel' }));
    await waitFor(() => expect(pelantikanApi.exportPelantikanMonitoring).toHaveBeenCalledWith('agenda-doc-1'));
    expect(pelantikanApi.downloadPelantikanMonitoring).toHaveBeenCalledWith(
      monitoringBlob,
      'monitoring_pelantikan_2026-11-10.xlsx',
    );

    // Open preview modal
    await user.click(screen.getByRole('button', { name: 'Pratinjau dokumen' }));
    const dialog = screen.getByRole('dialog', { name: 'Pratinjau Dokumen ND' });

    expect(within(dialog).getByText('Sheet: Mutasi')).toBeInTheDocument();
    expect(within(dialog).getByText('Sheet: Promosi')).toBeInTheDocument();
    expect(within(dialog).getByText('2 dokumen terpilih (2 pegawai)')).toBeInTheDocument();

    // Print appendix
    await user.click(within(dialog).getByRole('button', { name: 'Cetak Lampiran ND Pengantar' }));
    await waitFor(() => expect(pelantikanApi.generatePelantikanAppendix).toHaveBeenCalledWith('agenda-doc-1'));
    expect(pelantikanApi.downloadPelantikanAppendix).toHaveBeenCalledWith(
      appendixBlob,
      'lampiran_nd_pengantar_2026-11-10.docx',
    );

    // Exclude Luring document and download remaining Daring DOCX
    const luringCheckbox = within(dialog).getByRole('checkbox', {
      name: 'Sertakan dokumen Luring untuk Direktorat Sistem Informasi',
    });
    await user.click(luringCheckbox);
    expect(within(dialog).getByText('1 dokumen terpilih (1 pegawai)')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Buat dan unduh 1 dokumen' }));
    await waitFor(() => expect(pelantikanApi.generateSelectedPelantikanDocuments).toHaveBeenCalledWith(
      'agenda-doc-1',
      [11],
    ));
    expect(pelantikanApi.downloadPelantikanDocuments).toHaveBeenCalledWith(
      docxBlob,
      'undangan_pelantikan_2026-11-10.docx',
    );
    expect(screen.getByRole('status')).toHaveTextContent('Dokumen ND berhasil dibuat dan diunduh.');
  });

  it('locks preview actions when choices are unsaved until Simpan pilihan is clicked', async () => {
    vi.mocked(pelantikanApi.getPelantikanAgenda).mockResolvedValue(isolatedAgenda);
    vi.mocked(pelantikanApi.savePelantikanPeople).mockResolvedValue(isolatedAgenda);

    const user = userEvent.setup();
    renderPreviewRoute();

    expect(await screen.findByText('Adi')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Pilih Adi' }));

    await user.click(screen.getByRole('button', { name: 'Pratinjau dokumen' }));
    const dialog = screen.getByRole('dialog', { name: 'Pratinjau Dokumen ND' });

    expect(
      within(dialog).getByText('Pilihan belum disimpan. Simpan pilihan sebelum membuat dokumen.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Cetak Lampiran ND Pengantar' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: /Buat dan unduh/i })).toBeDisabled();

    await user.click(within(dialog).getByRole('button', { name: 'Simpan pilihan' }));
    await waitFor(() => expect(pelantikanApi.savePelantikanPeople).toHaveBeenCalledTimes(1));
  });
});
