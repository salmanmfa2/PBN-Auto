import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AbkMapPanel } from '../insight/AbkMapPanel';

const mocks = vi.hoisted(() => ({
  getPbnOpenDatabaseAbkMap: vi.fn(),
  setUnitStandardActive: vi.fn(),
}));

vi.mock('../../services/api', () => ({
  getPbnOpenDatabaseAbkMap: mocks.getPbnOpenDatabaseAbkMap,
  setUnitStandardActive: mocks.setUnitStandardActive,
}));

vi.mock('../../services/insightCache', () => ({
  buildFilterCacheKey: () => 'abk-map:test',
  readAbkMapUiPrefs: () => ({}),
  writeAbkMapUiPrefs: vi.fn(),
  readCachedTopoJson: vi.fn().mockResolvedValue(null),
  writeCachedTopoJson: vi.fn().mockResolvedValue(undefined),
  readInsightCache: vi.fn().mockResolvedValue(null),
  writeInsightCache: vi.fn().mockResolvedValue(undefined),
}));

const emptyFilters = {
  name: '',
  eselon: [],
  education: [],
  region: [],
  unit: [],
  rumpun: [],
};

const activeUnit = {
  id: 1,
  unit_name: 'Kanwil DJPb Prov. Aceh',
  kode_unit: 'W1',
  unit_type: 'Kantor Wilayah',
  kelas: null,
  provinsi: 'Aceh',
  region: 'Sumatera',
  latitude: 5.5,
  longitude: 95.3,
  total_bezetting: 20,
  total_standard: 25,
  total_fulfillment_pct: 80,
  staff_bezetting: 10,
  staff_standard: 12,
  staff_fulfillment_pct: 83.3,
  retiring_1y_total: 1,
  retiring_1y_staff: 0,
  is_active: true,
};

const inactiveUnit = {
  ...activeUnit,
  id: 2,
  unit_name: 'KPPN Nonaktif Test',
  kode_unit: 'K99',
  unit_type: 'KPPN',
  is_active: false,
};

describe('AbkMapPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPbnOpenDatabaseAbkMap.mockResolvedValue({
      dataset_id: 'pbncleaner.fetch_pbnopen',
      sheet_name: 'fetch_pbnopen',
      summary: {
        total_units: 1,
        mapped_units: 1,
        configured_total_units: 1,
        configured_staff_units: 1,
        overall_total_bezetting: 20,
        overall_total_standard: 25,
        overall_total_fulfillment_pct: 80,
        overall_staff_bezetting: 10,
        overall_staff_standard: 12,
        overall_staff_fulfillment_pct: 83.3,
      },
      units: [activeUnit, inactiveUnit],
    });
    mocks.setUnitStandardActive.mockResolvedValue({ ...activeUnit, is_active: false });
  });

  it('hides inactive units by default, reveals them on toggle, and allows deactivating a selected unit', async () => {
    const user = userEvent.setup();
    render(<AbkMapPanel filters={emptyFilters} canManageStandards={true} />);

    expect(await screen.findByText('Kanwil DJPb Prov. Aceh')).toBeInTheDocument();
    expect(screen.queryByText('KPPN Nonaktif Test')).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Tampilkan unit nonaktif \(1\)/i }));
    expect(screen.getByText('KPPN Nonaktif Test')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kanwil DJPb Prov\. Aceh/i }));
    await user.click(screen.getByRole('button', { name: 'Nonaktifkan Unit' }));

    await waitFor(() => {
      expect(mocks.setUnitStandardActive).toHaveBeenCalledWith(1, false);
    });
  });
});
