import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MpkDocumentPage from '../../../pages/MpkDocumentPage';
import type { MpkDocumentRecord } from '../../../types';

const mocks = vi.hoisted(() => ({
  getMpkDocuments: vi.fn(),
  openMpkDocument: vi.fn(),
  refreshMpkDocument: vi.fn(),
  deleteMpkDocumentVersion: vi.fn(),
  archiveMpkDocument: vi.fn(),
  restoreMpkDocument: vi.fn(),
  permanentlyDeleteMpkDocument: vi.fn(),
  createMpkDocument: vi.fn(),
  createMpkDocumentVersion: vi.fn(),
  updateMpkDocument: vi.fn(),
  showNoAuth: vi.fn(),
  reloadMenuPolicies: vi.fn(),
  sampleRecords: [
    {
      id: 101,
      base_document_id: null,
      root_document_id: 101,
      name: 'Pedoman Mutasi 2026',
      description: 'Panduan resmi pelaksanaan mutasi pegawai.',
      cluster: 'Mutasi',
      custom_cluster: null,
      cluster_display: 'Mutasi',
      document_url: 'https://example.com/pedoman-mutasi.pdf',
      has_document_password: false,
      high_security_encryption: false,
      last_updated: '2026-03-10',
      version_number: 1,
      version_label: 'v1.0',
      status: 'Active',
      created_by_user: 'admin',
      created_by_name: 'Admin MPK',
      updated_by_user: null,
      updated_by_name: null,
      created_at: '2026-03-10T08:00:00Z',
      updated_at: '2026-03-10T08:00:00Z',
      duplicate_warning: false,
    },
    {
      id: 102,
      base_document_id: null,
      root_document_id: 102,
      name: 'Rekap Kinerja Q1',
      description: 'Laporan evaluasi kinerja triwulan pertama.',
      cluster: 'Kinerja',
      custom_cluster: null,
      cluster_display: 'Kinerja',
      document_url: 'https://example.com/kinerja-q1.xlsx',
      has_document_password: true,
      high_security_encryption: false,
      last_updated: '2026-03-12',
      version_number: 2,
      version_label: 'v2.0',
      status: 'Active',
      created_by_user: 'admin',
      created_by_name: 'Admin MPK',
      updated_by_user: 'budi',
      updated_by_name: 'Budi',
      created_at: '2026-03-01T08:00:00Z',
      updated_at: '2026-03-12T09:00:00Z',
      duplicate_warning: false,
    },
  ] as MpkDocumentRecord[],
}));

vi.mock('../../../services/api', () => ({
  getMpkDocuments: mocks.getMpkDocuments,
  openMpkDocument: mocks.openMpkDocument,
  refreshMpkDocument: mocks.refreshMpkDocument,
  deleteMpkDocumentVersion: mocks.deleteMpkDocumentVersion,
  archiveMpkDocument: mocks.archiveMpkDocument,
  restoreMpkDocument: mocks.restoreMpkDocument,
  permanentlyDeleteMpkDocument: mocks.permanentlyDeleteMpkDocument,
  createMpkDocument: mocks.createMpkDocument,
  createMpkDocumentVersion: mocks.createMpkDocumentVersion,
  updateMpkDocument: mocks.updateMpkDocument,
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

describe('MpkDocumentPage smoke tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getMpkDocuments.mockResolvedValue({
      records: mocks.sampleRecords,
      total: 2,
      page: 1,
      page_size: 50,
      fixed_clusters: ['Mutasi', 'Kinerja', 'Grading', 'Research', 'IT', 'Other'],
      custom_clusters: [],
    });
  });

  it('loads documents, switches status filter, opens detail and add-document modal', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <MpkDocumentPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Bahan Pendukung MPK')).toBeInTheDocument();
    expect(await screen.findByText('Pedoman Mutasi 2026')).toBeInTheDocument();
    expect(screen.getByText('Rekap Kinerja Q1')).toBeInTheDocument();

    await user.click(screen.getByText('Arsip', { selector: 'button' }));
    await waitFor(() => {
      expect(mocks.getMpkDocuments).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'archived' }),
      );
    });

    await user.click(screen.getByText('Aktif', { selector: 'button' }));
    await user.click(screen.getByRole('button', { name: 'Pedoman Mutasi 2026' }));
    await waitFor(() => {
      expect(screen.getAllByText('Panduan resmi pelaksanaan mutasi pegawai.').length).toBeGreaterThan(1);
    });
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: /Tambah Dokumen/i }));
    expect(await screen.findByRole('button', { name: /Dokumen Baru/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Dokumen Baru/i }));
    expect(await screen.findByText(/Dokumen Baru · v1/i)).toBeInTheDocument();
  });
});
