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

    await user.click(screen.getByRole('checkbox', { name: /Nonaktif \(1\)/i }));
    expect(screen.getByText('KPPN Nonaktif Test')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kanwil DJPb Prov\. Aceh/i }));
    await user.click(screen.getByRole('button', { name: 'Nonaktifkan Unit' }));

    await waitFor(() => {
      expect(mocks.setUnitStandardActive).toHaveBeenCalledWith(1, false);
    });
  });

  it('supports template vs percentage sorting, status filtering, and exact 100% threshold scheme', async () => {
    const user = userEvent.setup();
    mocks.getPbnOpenDatabaseAbkMap.mockResolvedValue({
      dataset_id: 'pbncleaner.fetch_pbnopen',
      sheet_name: 'fetch_pbnopen',
      summary: {
        total_units: 3,
        mapped_units: 3,
        configured_total_units: 3,
        configured_staff_units: 3,
        overall_total_bezetting: 299,
        overall_total_standard: 300,
        overall_total_fulfillment_pct: 99.7,
        overall_staff_bezetting: 0,
        overall_staff_standard: 0,
        overall_staff_fulfillment_pct: null,
      },
      units: [
        { ...activeUnit, id: 1, unit_name: 'Unit Over', total_bezetting: 101, total_standard: 100, total_fulfillment_pct: 101 },
        { ...activeUnit, id: 2, unit_name: 'Unit Under', total_bezetting: 98, total_standard: 100, total_fulfillment_pct: 98 },
        { ...activeUnit, id: 3, unit_name: 'Unit Exact', total_bezetting: 100, total_standard: 100, total_fulfillment_pct: 100 },
      ],
    });

    render(<AbkMapPanel filters={emptyFilters} canManageStandards={false} />);
    await screen.findByText('Unit Under');

    // In default Ideal (75-125%) scheme, 98%, 100%, 101% are all Ideal (3)
    expect(screen.getByRole('button', { name: /Ideal \(75–125%\).*3/i })).toBeInTheDocument();

    // Switch to Tepat Standar (100%) scheme
    await user.click(screen.getByRole('button', { name: 'Tepat Standar (100%)' }));
    expect(screen.getByRole('button', { name: /Kurang \(<100%\).*1/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tepat Standar \(100%\).*1/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Berlebih \(>100%\).*1/i })).toBeInTheDocument();

    // Switch sort to template order (id 1, 2, 3 -> Unit Over first)
    await user.click(screen.getByRole('button', { name: 'Urutan Template' }));
    const rowsTemplate = screen.getAllByRole('row').slice(1);
    expect(rowsTemplate[0]).toHaveTextContent('Unit Over');
    expect(rowsTemplate[0]).toHaveTextContent('+1');
    expect(rowsTemplate[1]).toHaveTextContent('Unit Under');
    expect(rowsTemplate[1]).toHaveTextContent('-2');
    expect(rowsTemplate[2]).toHaveTextContent('Unit Exact');
    expect(rowsTemplate[2]).toHaveTextContent('100 / 100');
    expect(rowsTemplate[2]).toHaveTextContent('0');

    // Filter only Red (Kurang <100%)
    await user.click(screen.getByRole('button', { name: /Kurang \(<100%\).*Unit prioritas pemenuhan/i }));
    expect(screen.getByText('Unit Under')).toBeInTheDocument();
    expect(screen.queryByText('Unit Over')).not.toBeInTheDocument();
    expect(screen.queryByText('Unit Exact')).not.toBeInTheDocument();
  });
});
