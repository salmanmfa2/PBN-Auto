import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AnalyticsPage from '../../../pages/AnalyticsPage';

const mocks = vi.hoisted(() => ({
  getStoredDatasets: vi.fn(),
  restoreStoredDataset: vi.fn(),
  recommendCleaningMethod: vi.fn(),
  downloadCsv: vi.fn(),
  downloadExcel: vi.fn(),
  applyAutoClean: vi.fn(),
  showNoAuth: vi.fn(),
  reloadMenuPolicies: vi.fn(),
}));

vi.mock('../../../services/api', () => ({
  getStoredDatasets: mocks.getStoredDatasets,
  restoreStoredDataset: mocks.restoreStoredDataset,
  recommendCleaningMethod: mocks.recommendCleaningMethod,
  downloadCsv: mocks.downloadCsv,
  downloadExcel: mocks.downloadExcel,
  applyAutoClean: mocks.applyAutoClean,
  deleteStoredDataset: vi.fn(),
  updateStoredDatasetName: vi.fn(),
  uploadFile: vi.fn(),
  getDataset: vi.fn(),
  removeColumns: vi.fn(),
  renameColumns: vi.fn(),
  removeDuplicates: vi.fn(),
  deleteRows: vi.fn(),
  useFirstRowAsHeader: vi.fn(),
  downloadPowerPoint: vi.fn(),
  generatePowerPoint: vi.fn(),
  generateBaperjakatPowerPoint: vi.fn(),
  combinePowerPoints: vi.fn(),
  downloadCombinedPowerPoint: vi.fn(),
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

describe('AnalyticsPage smoke tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    mocks.getStoredDatasets.mockResolvedValue([
      {
        dataset_id: 'ds-12345678',
        run_name: 'PBN Open Q1 2026',
        original_filename: 'pbn_q1.xlsx',
        latest_version: 2,
        updated_at: '2026-03-10T08:00:00Z',
      },
    ]);
    mocks.restoreStoredDataset.mockResolvedValue({
      dataset_id: 'ds-12345678',
      selected_sheet: 'Sheet1',
      sheets: [
        {
          name: 'Sheet1',
          columns: ['Nama', 'NIP'],
          rows: [{ Nama: 'Budi', NIP: '19900101' }],
          row_count: 1,
          column_count: 2,
        },
      ],
      columns: ['Nama', 'NIP'],
      rows: [{ Nama: 'Budi', NIP: '19900101' }],
      row_count: 1,
      column_count: 2,
    });
    mocks.recommendCleaningMethod.mockResolvedValue({
      recommended_mode: 'PBN Open',
      reason: 'Kolom sesuai template PBN Open.',
    });
  });

  it('renders stored runs, opens guide modal, restores a run, and downloads CSV', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('PBN Analytics')).toBeInTheDocument();
    expect(await screen.findByText('PBN Open Q1 2026')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Cara Penggunaan \(Instant PBN Open\)/i }));
    expect(await screen.findByText('Panduan Operasional')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'PPT SITASI' }));
    expect(await screen.findByText(/Download data format Excel dari Sitasi/i)).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(await screen.findByText('Budi')).toBeInTheDocument();
    expect(screen.getByText('Auto Clean Pipeline')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Download filtered data as CSV' }));
    await waitFor(() => {
      expect(mocks.downloadCsv).toHaveBeenCalledWith('ds-12345678', 'Sheet1', {});
    });
  });
});
