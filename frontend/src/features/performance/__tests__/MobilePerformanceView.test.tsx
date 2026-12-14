import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PerformanceAnalysisPage from '../../../pages/PerformanceAnalysisPage';
import type { PerformanceUnitSummary } from '../api/performanceTypes';

const mocks = vi.hoisted(() => ({
  getPerformanceDashboard: vi.fn(),
  getPerformanceUnitComparison: vi.fn(),
  getPerformanceRecords: vi.fn(),
  getPerformanceInsight: vi.fn(),
  getPerformanceRecordFilterOptions: vi.fn(),
  updatePerformanceRecord: vi.fn(),
  downloadPerformanceRecordsExcel: vi.fn(),
  getPerformanceReportSummary: vi.fn(),
  downloadPerformanceReportPptx: vi.fn(),
}));

vi.mock('../api/performanceApi', () => ({
  getPerformanceDashboard: mocks.getPerformanceDashboard,
  getPerformanceUnitComparison: mocks.getPerformanceUnitComparison,
  getPerformanceRecords: mocks.getPerformanceRecords,
  getPerformanceInsight: mocks.getPerformanceInsight,
  getPerformanceRecordFilterOptions: mocks.getPerformanceRecordFilterOptions,
  updatePerformanceRecord: mocks.updatePerformanceRecord,
  downloadPerformanceRecordsExcel: mocks.downloadPerformanceRecordsExcel,
  getPerformanceReportSummary: mocks.getPerformanceReportSummary,
  downloadPerformanceReportPptx: mocks.downloadPerformanceReportPptx,
  getPerformanceEmployeeSources: vi.fn().mockResolvedValue([]),
  getPerformanceCorrectionSourcePeriods: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../services/performanceCache', () => ({
  clearPerformanceCache: vi.fn().mockResolvedValue(undefined),
  deletePerformanceCacheEntriesByPrefix: vi.fn().mockResolvedValue(undefined),
  readPerformanceCache: vi.fn().mockResolvedValue(null),
  readPerformanceRecordsViewState: vi.fn(() => ({ value: null, error: null })),
  writePerformanceCache: vi.fn().mockResolvedValue(undefined),
  writePerformanceRecordsViewState: vi.fn(),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      user: 'tester',
      name: 'Tester',
      auth_level: 3 as const,
      is_active: true,
      created_at: '2026-01-01',
    },
  }),
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    canEdit: () => true,
  }),
}));

const sampleRecord = {
  nama: 'Budi Santoso',
  nip: '198001012020011001',
  unit_eselon_ii: 'Unit A',
  unit_eselon_iii: 'Bidang A',
  unit_eselon_iv: 'Seksi A',
  eselon: 'III.A',
  unit_kerja_id: 10,
  nhk: 100,
  npk: 105,
  nhk_kalibrasi: 100,
  npk_kalibrasi: 105,
  nkp_awal: 100,
  rating_hasil_kerja_awal: 'Baik',
  rating_perilaku_kerja_awal: 'Baik',
  predikat_kinerja_awal: 'Baik',
  nilai_hukuman_disiplin: null,
  nilai_dampak_pelanggaran_disiplin: null,
  nilai_dampak_perilaku: null,
  nilai_koreksi: 0,
  nko: 100,
  nkp_perhitungan: 100,
  status_nkp_perhitungan: 'Tinggi',
  formula_used: '70:30',
  nkp_akhir: 100,
  rating_hasil_kerja: 'Baik',
  rating_perilaku_kerja: 'Baik',
  predikat_kinerja: 'Baik',
  status: 'Tinggi',
};

function makeUnit(label: string, children: PerformanceUnitSummary[] = []): PerformanceUnitSummary {
  return {
    label,
    unit_kerja_id: 10,
    nkp_awal_status_counts: {},
    nkp_perhitungan_status_counts: {},
    nkp_akhir_status_counts: {},
    employee_count: 10,
    average_npk: 100,
    npk_maksimal_count: 2,
    npk_maksimal_percentage: 20,
    average_nhk: 100,
    average_nkp_awal: 100,
    average_nko: 100,
    average_nkp_perhitungan: 100,
    nkp_perhitungan_sangat_istimewa_count: 1,
    nkp_perhitungan_sangat_istimewa_percentage: 10,
    hukdis_count: 0,
    dampak_pelanggaran_count: 0,
    dampak_perilaku_count: 0,
    correction: {
      count: 0,
      positive_count: 0,
      negative_count: 0,
      average: null,
      minimum: null,
      maximum: null,
    },
    correction_percentage: 0,
    average_nkp_akhir: 100,
    nkp_akhir_sangat_istimewa_count: 1,
    nkp_akhir_sangat_istimewa_percentage: 10,
    status_gap_count: 0,
    comparison: {},
    children,
  };
}

const sampleDashboard = {
  dataset: {
    period: 'Q3-2026',
    row_count: 1,
    revision: 1,
    employee_source: 'fetch_pbnopen',
    uploaded_at: '2026-12-01',
    uploaded_by_user: 'tester',
    uploaded_by_name: 'Tester',
  },
  previous_period: null,
  available_periods: [{ period: 'Q3-2026', row_count: 1 }],
  total_employees: 1,
  unit_eselon_ii_options: ['Unit A'],
  unit_eselon_iii_options: ['Bidang A'],
  unit_eselon_iv_options: ['Seksi A'],
  eselon_options: ['III.A'],
  unit_eselon_options: ['III.A', 'IV.A'],
  overview: {
    label: 'Seluruh',
    employee_count: 10,
    npk_maksimal_count: 3,
    npk_maksimal_percentage: 30,
    hukdis_count: 0,
    dampak_pelanggaran_count: 0,
    dampak_perilaku_count: 0,
    correction: {
      count: 0,
      positive_count: 0,
      negative_count: 0,
      average: null,
      minimum: null,
      maximum: null,
    },
    histogram: [],
    status_counts: { 'Sangat Istimewa': 0, Istimewa: 0, Tinggi: 1, Sedang: 0, Rendah: 0 },
  },
  overview_previous: null,
  overview_comparison: {},
  overview_unit_sangat_istimewa: [],
  units: [makeUnit('Unit A', [makeUnit('Bidang A')])],
};

function stubMobileViewport() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(max-width: 767px)' || query === '(pointer: coarse)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('Mobile Analisis Kinerja (< 768px)', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    stubMobileViewport();

    mocks.getPerformanceDashboard.mockResolvedValue(sampleDashboard);
    mocks.getPerformanceRecords.mockResolvedValue({
      period: 'Q3-2026',
      page: 1,
      page_size: 50,
      total: 1,
      records: [sampleRecord],
      filter_options: {
        unit_eselon_ii: ['Unit A'],
        unit_eselon_iii: ['Bidang A'],
        unit_eselon_iv: ['Seksi A'],
        eselon: ['III.A'],
      },
      numeric_ranges: {},
    });
    mocks.getPerformanceInsight.mockResolvedValue({
      content: '',
      updated_at: null,
      updated_by_name: null,
    });
    mocks.getPerformanceRecordFilterOptions.mockResolvedValue({
      filter_options: {
        unit_eselon_ii: ['Unit A'],
        unit_eselon_iii: ['Bidang A'],
        unit_eselon_iv: ['Seksi A'],
        eselon: ['III.A'],
      },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('renders mobile header with period selector and opens Overview filter BottomSheet', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PerformanceAnalysisPage />
      </MemoryRouter>,
    );

    expect(await screen.findByLabelText('Pilih periode dataset kinerja')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Filter Overview/i }));
    expect(screen.getByText('Filter Overview Kinerja')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Terapkan' }));
  });

  it('defaults Unit Eselon II & Employee tabs to mobile cards with drilldown, Kartu/Tabel toggle, and filter sheet', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PerformanceAnalysisPage />
      </MemoryRouter>,
    );

    await screen.findByLabelText('Pilih periode dataset kinerja');

    const tabs = screen.getAllByRole('tab');
    await user.click(tabs[1]);

    expect(await screen.findByRole('button', { name: /Drilldown Es\. III \(1\)/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Drilldown Es\. III \(1\)/i }));
    expect(screen.getByText('Bidang A')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tabel' }));
    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Kartu' }));

    await user.click(tabs[2]);
    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Filter Pegawai/i }));
    expect(screen.getByText('Filter Daftar Pegawai')).toBeInTheDocument();
  });
});
