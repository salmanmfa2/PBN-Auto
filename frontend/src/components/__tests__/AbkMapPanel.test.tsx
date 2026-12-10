import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AbkMapPanel } from '../insight/AbkMapPanel';

const mocks = vi.hoisted(() => ({
  getPbnOpenDatabaseAbkMap: vi.fn(),
  setUnitStandardActive: vi.fn(),
  exportAbkMapToPng: vi.fn(),
}));

vi.mock('../../services/api', () => ({
  getPbnOpenDatabaseAbkMap: mocks.getPbnOpenDatabaseAbkMap,
  setUnitStandardActive: mocks.setUnitStandardActive,
}));

vi.mock('../insight/abkMapExport', () => ({
  exportAbkMapToPng: mocks.exportAbkMapToPng,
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

  it('filters summary cards and unit list when selecting a map region preset', async () => {
    const user = userEvent.setup();
    mocks.getPbnOpenDatabaseAbkMap.mockResolvedValue({
      dataset_id: 'pbncleaner.fetch_pbnopen',
      sheet_name: 'fetch_pbnopen',
      summary: {
        total_units: 3,
        mapped_units: 3,
        configured_total_units: 3,
        configured_staff_units: 3,
        overall_total_bezetting: 130,
        overall_total_standard: 150,
        overall_total_fulfillment_pct: 86.7,
        overall_staff_bezetting: 0,
        overall_staff_standard: 0,
        overall_staff_fulfillment_pct: null,
      },
      units: [
        { ...activeUnit, id: 1, unit_name: 'KPPN Medan', region: 'Sumatera', provinsi: 'Sumatera Utara', total_bezetting: 50, total_standard: 100, total_fulfillment_pct: 50 },
        { ...activeUnit, id: 2, unit_name: 'KPPN Jakarta', region: 'Jawa', provinsi: 'DKI Jakarta', total_bezetting: 50, total_standard: 25, total_fulfillment_pct: 200 },
        { ...activeUnit, id: 3, unit_name: 'KPPN Kupang', region: 'Bali Nustra', provinsi: 'Nusa Tenggara Timur', total_bezetting: 30, total_standard: 25, total_fulfillment_pct: 120 },
      ],
    });

    render(<AbkMapPanel filters={emptyFilters} canManageStandards={false} />);
    await screen.findByText('KPPN Medan');

    // National summary card shows all 3 units: 130 / 150 (86.7%)
    expect(screen.getByRole('button', { name: /Pemenuhan Nasional.*86\.7%/i })).toBeInTheDocument();

    // Select Sumatera region
    await user.click(screen.getByRole('button', { name: 'Sumatera' }));
    expect(screen.getByRole('button', { name: /Pemenuhan Sumatera.*50%/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kurang \(<75%\).*1/i })).toBeInTheDocument();
    expect(screen.getByText('KPPN Medan')).toBeInTheDocument();
    expect(screen.queryByText('KPPN Jakarta')).not.toBeInTheDocument();

    // Select Bali & Nusra region (matches 'Bali Nustra' in DB)
    await user.click(screen.getByRole('button', { name: 'Bali & Nusra' }));
    expect(screen.getByRole('button', { name: /Pemenuhan Bali & Nusra.*120%/i })).toBeInTheDocument();
    expect(screen.getByText('KPPN Kupang')).toBeInTheDocument();
    expect(screen.queryByText('KPPN Medan')).not.toBeInTheDocument();

    // Reset to Indonesia
    await user.click(screen.getByRole('button', { name: 'Indonesia' }));
    expect(screen.getByRole('button', { name: /Pemenuhan Nasional.*86\.7%/i })).toBeInTheDocument();
    expect(screen.getByText('KPPN Medan')).toBeInTheDocument();
    expect(screen.getByText('KPPN Jakarta')).toBeInTheDocument();
    expect(screen.getByText('KPPN Kupang')).toBeInTheDocument();
  });

  it('exports the map as PNG in chosen dark or light mode with current filter state', async () => {
    const user = userEvent.setup();
    mocks.exportAbkMapToPng.mockResolvedValue(undefined);

    render(<AbkMapPanel filters={emptyFilters} canManageStandards={false} />);
    await screen.findByText('Kanwil DJPb Prov. Aceh');

    await user.click(screen.getByRole('button', { name: 'Sumatera' }));
    await user.click(screen.getByRole('button', { name: /Download PNG/i }));
    await user.click(screen.getByRole('menuitem', { name: /Mode Terang \(Light\)/i }));

      await waitFor(() => {
      expect(mocks.exportAbkMapToPng).toHaveBeenCalledWith(
        expect.any(SVGSVGElement),
        'light',
        expect.objectContaining({
          regionKey: 'sumatera',
          regionLabel: 'Sumatera',
          overallLabel: 'Pemenuhan Sumatera',
          mode: 'total',
          horizon: 'current',
        }),
      );
    });
  });

  it('supports Zona Unit mode, Zona dropdown filtering across modes, and Zona PNG export', async () => {
    const user = userEvent.setup();
    mocks.exportAbkMapToPng.mockResolvedValue(undefined);
    mocks.getPbnOpenDatabaseAbkMap.mockResolvedValue({
      dataset_id: 'pbncleaner.fetch_pbnopen',
      sheet_name: 'fetch_pbnopen',
      summary: {
        total_units: 4,
        mapped_units: 4,
        configured_total_units: 4,
        configured_staff_units: 4,
        overall_total_bezetting: 80,
        overall_total_standard: 100,
        overall_total_fulfillment_pct: 80,
        overall_staff_bezetting: 40,
        overall_staff_standard: 50,
        overall_staff_fulfillment_pct: 80,
      },
      units: [
        { ...activeUnit, id: 1, unit_name: 'Unit Perintis', zona: 'Perintis' },
        { ...activeUnit, id: 2, unit_name: 'Unit Berkembang', zona: 'Berkembang' },
        { ...activeUnit, id: 3, unit_name: 'Unit Mapan', zona: 'Mapan' },
        { ...activeUnit, id: 4, unit_name: 'Unit Strategis', zona: 'Strategis' },
      ],
    });

    render(<AbkMapPanel filters={emptyFilters} canManageStandards={false} />);
    await screen.findByText('Unit Perintis');

    // Zona dropdown works while still in Ideal (75-125%) mode
    const zonaSelect = screen.getByLabelText('Zona:');
    await user.selectOptions(zonaSelect, 'Mapan');
    expect(screen.getByText('Unit Mapan')).toBeInTheDocument();
    expect(screen.queryByText('Unit Perintis')).not.toBeInTheDocument();
    await user.selectOptions(zonaSelect, 'all');

    // Switch to Zona Unit toggle
    await user.click(screen.getByRole('button', { name: 'Zona Unit' }));
    expect(screen.getByRole('button', { name: /Perintis.*Klasifikasi Zona Merah/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Berkembang.*Klasifikasi Zona Kuning/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Mapan.*Klasifikasi Zona Hijau/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Strategis.*Klasifikasi Zona Biru/i })).toBeInTheDocument();

    // Clicking Perintis summary card filters table & syncs Zona dropdown
    await user.click(screen.getByRole('button', { name: /Perintis.*Klasifikasi Zona Merah/i }));
    expect(screen.getByText('Unit Perintis')).toBeInTheDocument();
    expect(screen.queryByText('Unit Strategis')).not.toBeInTheDocument();
    expect((zonaSelect as HTMLSelectElement).value).toBe('Perintis');

    // Export PNG passes Zona metadata
    await user.click(screen.getByRole('button', { name: /Download PNG/i }));
    await user.click(screen.getByRole('menuitem', { name: /Mode Gelap \(Dark\)/i }));

    await waitFor(() => {
      expect(mocks.exportAbkMapToPng).toHaveBeenCalledWith(
        expect.any(SVGSVGElement),
        'dark',
        expect.objectContaining({
          scheme: 'zona',
          zonaFilter: 'Perintis',
          zonaCounts: {
            Perintis: 1,
            Berkembang: 1,
            Mapan: 1,
            Strategis: 1,
            unset: 0,
          },
        }),
      );
    });
  });
});
