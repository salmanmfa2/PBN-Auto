import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DownloadDataPanel } from '../insight/DownloadDataPanel';

const mocks = vi.hoisted(() => ({
  getPbnOpenDownloadColumns: vi.fn(),
  downloadPbnOpenDataset: vi.fn(),
}));

vi.mock('../../services/api', () => ({
  getPbnOpenDownloadColumns: mocks.getPbnOpenDownloadColumns,
  downloadPbnOpenDataset: mocks.downloadPbnOpenDataset,
}));

const emptyFilters = {
  name: '',
  eselon: [],
  education: [],
  region: [],
  unit: [],
  rumpun: [],
};

describe('DownloadDataPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPbnOpenDownloadColumns.mockResolvedValue({
      dataset_id: 'pbncleaner.fetch_pbnopen',
      sheet_name: 'fetch_pbnopen',
      total_rows: 120,
      unfiltered_rows: 250,
      columns: [
        { key: 'src:NIP', label: 'NIP', group: 'source', source_table: 'fetch_pbnopen', default_selected: true },
        { key: 'src:Nama Gelar', label: 'Nama Gelar', group: 'source', source_table: 'fetch_pbnopen', default_selected: true },
        { key: 'ref_abk:unit_type', label: 'Ref Lokasi · Tipe Unit', group: 'location', source_table: 'ref_abk_unit', default_selected: false },
        { key: 'ref_key:eselon_id', label: 'Ref Key · eselon_id', group: 'ref_keys', source_table: 'ref_eselon', default_selected: false },
      ],
    });
    mocks.downloadPbnOpenDataset.mockResolvedValue(new Blob(['ok']));
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:test') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  });

  it('defaults to fetch_pbnopen columns checked and allows optional reference columns & format download', async () => {
    const user = userEvent.setup();
    render(<DownloadDataPanel filters={emptyFilters} />);

    const nipCheckbox = await screen.findByRole('checkbox', { name: 'NIP' });
    const unitTypeCheckbox = screen.getByRole('checkbox', { name: 'Ref Lokasi · Tipe Unit' });
    const eselonKeyCheckbox = screen.getByRole('checkbox', { name: 'Ref Key · eselon_id' });

    expect(nipCheckbox).toBeChecked();
    expect(unitTypeCheckbox).not.toBeChecked();
    expect(eselonKeyCheckbox).not.toBeChecked();

    await user.click(unitTypeCheckbox);
    await user.click(eselonKeyCheckbox);
    await user.click(screen.getByRole('button', { name: 'CSV (.csv)' }));
    await user.click(screen.getByRole('button', { name: /Unduh CSV/i }));

    await waitFor(() => {
      expect(mocks.downloadPbnOpenDataset).toHaveBeenCalledWith({
        filters: emptyFilters,
        columns: ['src:NIP', 'src:Nama Gelar', 'ref_abk:unit_type', 'ref_key:eselon_id'],
        format: 'csv',
        ignore_filters: false,
      });
    });
  });
});
