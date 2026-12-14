import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PerformanceAnalysisPage from '../../../pages/PerformanceAnalysisPage';
import { formatShortUnitEselonIILabel } from '../../../components/performance/PerformanceVisuals';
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
  currentAuthLevel: 3 as 1 | 2 | 3 | 4 | 5,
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
      user: mocks.currentAuthLevel === 5 ? 'guestkinerja' : 'tester',
      name: mocks.currentAuthLevel === 5 ? 'Visitor Kinerja' : 'Tester',
      auth_level: mocks.currentAuthLevel,
      is_active: true,
      created_at: '2026-01-01',
    },
  }),
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    canEdit: () => mocks.currentAuthLevel !== 5,
  }),
}));

const record = {
  nama: 'Budi Santoso',
  nip: '198001012020011001',
  unit_eselon_ii: 'Unit A',
  unit_eselon_iii: 'Unit III',
  unit_eselon_iv: 'Unit IV',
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

const dashboard = {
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
  unit_eselon_iii_options: ['Unit III'],
  unit_eselon_iv_options: ['Unit IV'],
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
    status_counts: {
      'Sangat Istimewa': 0,
      Istimewa: 0,
      Tinggi: 1,
      Sedang: 0,
      Rendah: 0,
    },
  },
  overview_previous: null,
  overview_comparison: {},
  overview_unit_sangat_istimewa: [
    {
      label: 'Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Jawa Barat',
      employee_count: 10,
      sangat_istimewa_count: 8,
      sangat_istimewa_percentage: 80,
      nkp_perhitungan_sangat_istimewa_count: 5,
      nkp_perhitungan_sangat_istimewa_percentage: 50,
      previous_employee_count: null,
      previous_sangat_istimewa_count: null,
      previous_sangat_istimewa_percentage: null,
    },
    {
      label: 'Direktorat Pengelolaan Kas Negara',
      employee_count: 10,
      sangat_istimewa_count: 4,
      sangat_istimewa_percentage: 40,
      nkp_perhitungan_sangat_istimewa_count: 6,
      nkp_perhitungan_sangat_istimewa_percentage: 60,
      previous_employee_count: null,
      previous_sangat_istimewa_count: null,
      previous_sangat_istimewa_percentage: null,
    },
  ],
  units: [],
};

function makeUnit(label: string): PerformanceUnitSummary {
  return {
    label,
    unit_kerja_id: 10,
    nkp_awal_status_counts: {},
    nkp_perhitungan_status_counts: {},
    nkp_akhir_status_counts: {},
    employee_count: 1,
    average_npk: 100,
    npk_maksimal_count: 0,
    npk_maksimal_percentage: 0,
    average_nhk: 100,
    average_nkp_awal: 100,
    average_nko: 100,
    average_nkp_perhitungan: 100,
    nkp_perhitungan_sangat_istimewa_count: 0,
    nkp_perhitungan_sangat_istimewa_percentage: 0,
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
    nkp_akhir_sangat_istimewa_count: 0,
    nkp_akhir_sangat_istimewa_percentage: 0,
    status_gap_count: 0,
    comparison: {},
    children: [],
  };
}

const recordsResponse = {
  period: 'Q3-2026',
  page: 1,
  page_size: 50,
  total: 1,
  records: [record],
  filter_options: {
    unit_eselon_ii: ['Unit A'],
    unit_eselon_iii: ['Unit III'],
    unit_eselon_iv: ['Unit IV'],
    eselon: ['III.A'],
  },
  numeric_ranges: {},
};

function renderPage() {
  return render(
    <MemoryRouter>
      <PerformanceAnalysisPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  mocks.getPerformanceDashboard.mockResolvedValue(dashboard);
  mocks.getPerformanceRecords.mockResolvedValue(recordsResponse);
  mocks.getPerformanceInsight.mockResolvedValue({
    content: '',
    updated_at: null,
    updated_by_name: null,
  });
  mocks.getPerformanceRecordFilterOptions.mockResolvedValue({
    filter_options: recordsResponse.filter_options,
  });
  mocks.updatePerformanceRecord.mockImplementation(
    (_nip: string, payload: Record<string, unknown>) => Promise.resolve({
      period: 'Q3-2026',
      record: { ...record, ...payload },
      changed: true,
    }),
  );
  mocks.downloadPerformanceRecordsExcel.mockResolvedValue(new Blob(['test'], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }));

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: vi.fn(() => 'blob:test'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: vi.fn(),
  });
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('PerformanceAnalysisPage characterization', () => {
  it('loads the dashboard and employees table', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Analisis Kinerja DJPb' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Daftar Pegawai' }));

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Tabel daftar pegawai' })).toBeInTheDocument();
  });

  it('places Cetak Laporan beside Compare QoQ and opens the report preview', async () => {
    const user = userEvent.setup();
    renderPage();

    const printButton = await screen.findByRole('button', { name: 'Cetak Laporan' });
    const compareButton = screen.getByRole('button', {
      name: 'Bandingkan periode terpilih dengan periode sebelumnya',
    });

    expect(printButton.parentElement).toBe(compareButton.parentElement);
    expect(
      printButton.compareDocumentPosition(compareButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);

    await user.click(printButton);

    expect(await screen.findByRole('dialog', {
      name: 'Pratinjau Laporan Eksekutif Kinerja (16:9)',
    })).toBeInTheDocument();
  });

  it('applies employee search filtering', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('tab', { name: 'Daftar Pegawai' }));
    const search = await screen.findByPlaceholderText('Masukkan nama atau NIP...');
    await user.clear(search);
    await user.type(search, 'Budi');

    await waitFor(() => {
      expect(mocks.getPerformanceRecords).toHaveBeenCalledWith(
        1,
        50,
        'Budi',
        expect.any(Object),
        'nama',
        'asc',
        undefined,
      );
    }, { timeout: 3000 });
  });

  it('opens edit mode, saves a performance record, and exports the table', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('tab', { name: 'Daftar Pegawai' }));
    await screen.findByText('Budi Santoso');

    await user.click(screen.getByRole('button', { name: 'Edit data Budi Santoso, NIP 198001012020011001' }));
    const dialog = await screen.findByRole('dialog', { name: /Edit Pegawai/ });
    expect(within(dialog).getByDisplayValue('Budi Santoso')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Simpan Perubahan' }));

    await waitFor(() => {
      expect(mocks.updatePerformanceRecord).toHaveBeenCalled();
    });

    await user.click(screen.getByRole('button', { name: 'Unduh daftar pegawai sebagai Excel' }));
    await waitFor(() => {
      expect(mocks.downloadPerformanceRecordsExcel).toHaveBeenCalled();
    });
  });

  it('shortens Unit Eselon II names for the Overview chart', () => {
    expect(
      formatShortUnitEselonIILabel('Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Jawa Barat'),
    ).toBe('Jawa Barat');
    expect(formatShortUnitEselonIILabel('Sekretariat Direktorat Jenderal')).toBe('Setditjen');
    expect(formatShortUnitEselonIILabel('Direktorat Pengelolaan Kas Negara')).toBe('Dit. PKN');
    expect(formatShortUnitEselonIILabel('Tenaga Pengkaji Bidang Perbendaharaan')).toBe('Tenji');
    expect(formatShortUnitEselonIILabel('Unidentified')).toBe('Unidentified');
  });

  it('renders Sangat Istimewa unit bar chart in Overview and multi-select Eselon checkboxes in Unit Eselon II tab', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(
      await screen.findByRole('heading', {
        name: 'Persentase NKP Akhir Sangat Istimewa per Unit Eselon II',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Jumlah NPK 120')).toBeInTheDocument();
    expect(screen.getByText('30%')).toBeInTheDocument();
    const chartList = screen.getByRole('list', {
      name: 'Grafik persentase NKP Akhir Sangat Istimewa per Unit Eselon II',
    });
    expect(within(chartList).getByText('Jawa Barat')).toBeInTheDocument();
    expect(within(chartList).getByText('80%')).toBeInTheDocument();
    expect(within(chartList).getByText('Dit. PKN')).toBeInTheDocument();
    expect(within(chartList).getByText('40%')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Unit Eselon II' }));
    const eselonSummary = screen.getByText('Semua Eselon').closest('summary');
    expect(eselonSummary).not.toBeNull();
    await user.click(eselonSummary!);

    await user.click(screen.getByRole('checkbox', { name: 'III.A' }));
    await user.click(screen.getByRole('checkbox', { name: 'IV.A' }));

    await waitFor(() => {
      expect(mocks.getPerformanceDashboard).toHaveBeenLastCalledWith(
        [],
        [],
        undefined,
        [],
        [],
        ['III.A', 'IV.A'],
      );
    });
  });

  it('places Periode Dataset, Periode Aktif, and Kelola Dataset in a collapsible sidebar', async () => {
    const user = userEvent.setup();
    renderPage();

    const sidebar = await screen.findByRole('complementary', {
      name: 'Panel periode dan pengelolaan dataset',
    });
    expect(within(sidebar).getByText('Periode Aktif')).toBeInTheDocument();
    expect(within(sidebar).getByText('Periode Dataset')).toBeInTheDocument();
    expect(
      within(sidebar).getByRole('button', { name: 'Kelola dataset dan sinkronkan koreksi' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sembunyikan sidebar dataset' }));
    expect(
      screen.queryByRole('complementary', { name: 'Panel periode dan pengelolaan dataset' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Panel Dataset/i }));
    expect(
      await screen.findByRole('complementary', { name: 'Panel periode dan pengelolaan dataset' }),
    ).toBeInTheDocument();
  });

  it('flags stale data while a filter recalculation is still running', async () => {
    const user = userEvent.setup();
    let resolveRefresh: ((value: typeof dashboard) => void) | undefined;
    const pendingRefresh = new Promise<typeof dashboard>((resolve) => {
      resolveRefresh = resolve;
    });
    mocks.getPerformanceDashboard
      .mockResolvedValueOnce(dashboard)
      .mockReturnValueOnce(pendingRefresh);

    renderPage();

    await screen.findByRole('heading', { name: 'Analisis Kinerja DJPb' });
    await user.click(screen.getByRole('tab', { name: 'Unit Eselon II' }));
    const eselonSummary = screen.getByText('Semua Eselon').closest('summary');
    expect(eselonSummary).not.toBeNull();
    await user.click(eselonSummary!);
    await user.click(screen.getByRole('checkbox', { name: 'III.A' }));

    expect(
      await screen.findByText('Menghitung ulang Analisis Kinerja…'),
    ).toBeInTheDocument();
    expect(screen.getByText('Menghitung ulang data…')).toBeInTheDocument();

    await act(async () => {
      resolveRefresh?.(dashboard);
      await pendingRefresh;
    });

    await waitFor(() => {
      expect(
        screen.queryByText('Menghitung ulang Analisis Kinerja…'),
      ).not.toBeInTheDocument();
    });
  });

  it('loads the unit comparison on demand when the compare button is opened', async () => {
    const user = userEvent.setup();
    mocks.getPerformanceDashboard.mockResolvedValue({
      ...dashboard,
      previous_period: 'Q2-2026',
      units: [makeUnit('Unit A')],
    });
    mocks.getPerformanceUnitComparison.mockResolvedValue({
      label: 'Unit A',
      period: 'Q3-2026',
      previous_period: 'Q2-2026',
      comparison: {
        average_npk: {
          current: 100,
          previous: 90,
          delta: 10,
          percentage_change: 11.11,
        },
      },
    });

    renderPage();

    await screen.findByRole('heading', { name: 'Analisis Kinerja DJPb' });
    await user.click(screen.getByRole('tab', { name: 'Unit Eselon II' }));
    await user.click(
      await screen.findByRole('button', {
        name: 'Bandingkan metrik Unit A dengan periode sebelumnya',
      }),
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Perbandingan Kinerja · Unit A',
    });
    expect(within(dialog).getByText('Rata-rata NPK')).toBeInTheDocument();
    expect(within(dialog).getByText('90')).toBeInTheDocument();
    expect(mocks.getPerformanceUnitComparison).toHaveBeenCalledWith(
      'Unit A',
      undefined,
      undefined,
      [],
      'Q3-2026',
    );
  });

  it('passes the active Eselon filter to the unit comparison request', async () => {
    const user = userEvent.setup();
    mocks.getPerformanceDashboard.mockResolvedValue({
      ...dashboard,
      previous_period: 'Q2-2026',
      units: [makeUnit('Unit A')],
    });
    mocks.getPerformanceUnitComparison.mockResolvedValue({
      label: 'Unit A',
      period: 'Q3-2026',
      previous_period: 'Q2-2026',
      comparison: {},
    });

    renderPage();

    await screen.findByRole('heading', { name: 'Analisis Kinerja DJPb' });
    await user.click(screen.getByRole('tab', { name: 'Unit Eselon II' }));
    const eselonSummary = screen.getByText('Semua Eselon').closest('summary');
    expect(eselonSummary).not.toBeNull();
    await user.click(eselonSummary!);
    await user.click(screen.getByRole('checkbox', { name: 'III.A' }));

    await waitFor(() => {
      expect(mocks.getPerformanceDashboard).toHaveBeenLastCalledWith(
        [],
        [],
        undefined,
        [],
        [],
        ['III.A'],
      );
    }, { timeout: 3000 });

    await user.click(
      await screen.findByRole('button', {
        name: 'Bandingkan metrik Unit A dengan periode sebelumnya',
      }),
    );

    await waitFor(() => {
      expect(mocks.getPerformanceUnitComparison).toHaveBeenCalledWith(
        'Unit A',
        undefined,
        undefined,
        ['III.A'],
        'Q3-2026',
      );
    });
  });

  it('opens the NPK Maksimal Top 5 / Lowest 5 ranking from the card', async () => {
    const user = userEvent.setup();
    mocks.getPerformanceDashboard.mockResolvedValue({
      ...dashboard,
      overview_unit_npk_maksimal: [
        {
          label: 'Unit A',
          employee_count: 10,
          npk_maksimal_count: 5,
          npk_maksimal_percentage: 50,
        },
        {
          label: 'Unit B',
          employee_count: 10,
          npk_maksimal_count: 0,
          npk_maksimal_percentage: 0,
        },
      ],
    });

    renderPage();

    await screen.findByRole('heading', { name: 'Analisis Kinerja DJPb' });
    const rankingButton = await screen.findByRole('button', {
      name: 'Tampilkan Top 5 dan Lowest 5 unit berdasarkan NPK Maksimal',
    });
    await waitFor(() => expect(rankingButton).toBeEnabled());
    await user.click(rankingButton);

    const dialog = await screen.findByRole('dialog', {
      name: /Peringkat NPK Maksimal/,
    });
    expect(within(dialog).getAllByText('Unit A').length).toBeGreaterThan(0);
    expect(within(dialog).getByText('Lowest 5 Unit')).toBeInTheDocument();
  });

  it('shows blurred No Access overlay on Daftar Pegawai tab for Visitor (level 5) without fetching records', async () => {
    mocks.currentAuthLevel = 5;
    try {
      const user = userEvent.setup();
      renderPage();

      await screen.findByRole('heading', { name: 'Analisis Kinerja DJPb' });
      expect(screen.getByRole('button', { name: 'Cetak Laporan' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Kelola dataset/i })).not.toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Daftar Pegawai' }));

      const alert = await screen.findByRole('alert');
      expect(within(alert).getByRole('heading', { name: 'No Access' })).toBeInTheDocument();
      expect(within(alert).getByText(/Anda tidak memiliki akses ke tab/i)).toBeInTheDocument();
      expect(mocks.getPerformanceRecords).not.toHaveBeenCalled();
    } finally {
      mocks.currentAuthLevel = 3;
    }
  });
});
