import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PerformanceReportSummaryResponse } from '../api/performanceTypes';
import { PerformanceReportModal } from '../components/report/PerformanceReportModal';

const mocks = vi.hoisted(() => ({
  getPerformanceReportSummary: vi.fn(),
  downloadPerformanceReportPptx: vi.fn(),
}));

vi.mock('../api/performanceApi', () => ({
  getPerformanceReportSummary: mocks.getPerformanceReportSummary,
  downloadPerformanceReportPptx: mocks.downloadPerformanceReportPptx,
}));

function buildSummary(
  overrides: Partial<PerformanceReportSummaryResponse> = {},
): PerformanceReportSummaryResponse {
  return {
    period: 'Q3-2026',
    quarter: 'Q3',
    year: '2026',
    previous_period: 'Q2-2026',
    unit_eselon_ii_filter: [],
    eselon_filter: [],
    unit_label: 'DJPb',
    eselon_label: 'All',
    has_custom_units: false,
    kpi: {
      employee_count: 6420,
      average_npk: 114.8,
      average_nkp_awal: 112.1,
      average_nkp_perhitungan: 113.2,
      average_nkp_akhir: 113.9,
      comparison: {
        employee_count: { current: 6420, previous: 6340, delta: 80, percentage_change: 1.26 },
        average_npk: { current: 114.8, previous: 114.4, delta: 0.4, percentage_change: 0.35 },
        average_nkp_awal: { current: 112.1, previous: 111.8, delta: 0.3, percentage_change: 0.27 },
        average_nkp_perhitungan: { current: 113.2, previous: 113.0, delta: 0.2, percentage_change: 0.18 },
        average_nkp_akhir: { current: 113.9, previous: 113.5, delta: 0.4, percentage_change: 0.35 },
      },
    },
    status_rows: [
      {
        status: 'Sangat Istimewa',
        previous_count: 1141,
        previous_percentage: 18,
        before_correction_count: 1027,
        before_correction_percentage: 16,
        current_count: 1348,
        current_percentage: 21,
        delta_vs_previous_pp: 3,
      },
      {
        status: 'Istimewa',
        previous_count: 3424,
        previous_percentage: 54,
        before_correction_count: 3531,
        before_correction_percentage: 55,
        current_count: 3338,
        current_percentage: 52,
        delta_vs_previous_pp: -2,
      },
    ],
    correction: {
      count: 795,
      percentage: 12.38,
      positive_count: 612,
      negative_count: 183,
      upgraded_to_sangat_istimewa_count: 142,
      downgraded_from_sangat_istimewa_count: 18,
      top_corrected_units: [
        {
          label: 'Kanwil DJPb Prov. Bali',
          employee_count: 120,
          correction_count: 41,
          correction_percentage: 34.17,
        },
      ],
    },
    governance: {
      hukdis_count: 4,
      hukdis_delta: -1,
      dampak_pelanggaran_count: 2,
      dampak_pelanggaran_delta: 0,
      dampak_perilaku_count: 1,
      dampak_perilaku_delta: 1,
    },
    npk_maksimal_top5: [
      { label: 'Kanwil DJPb Prov. Bali', employee_count: 120, npk_maksimal_count: 58, npk_maksimal_percentage: 48.3 },
    ],
    npk_maksimal_lowest5: [
      { label: 'Direktorat A', employee_count: 100, npk_maksimal_count: 4, npk_maksimal_percentage: 4.0 },
    ],
    unit_sangat_istimewa: [
      {
        label: 'Kanwil DJPb Prov. Bali',
        employee_count: 120,
        sangat_istimewa_count: 50,
        sangat_istimewa_percentage: 41.7,
        nkp_perhitungan_sangat_istimewa_count: 40,
        nkp_perhitungan_sangat_istimewa_percentage: 33.3,
        previous_employee_count: 118,
        previous_sangat_istimewa_count: 45,
        previous_sangat_istimewa_percentage: 38.1,
      },
    ],
    eselon_summary: [
      { eselon: 'Eselon III', employee_count: 215, average_nkp_akhir: 115.1, sangat_istimewa_count: 67, sangat_istimewa_percentage: 31.2 },
    ],
    generated_by: 'Visitor Kinerja',
    generated_at: '12 Des 2026 16:05 WIB',
    ...overrides,
  };
}

describe('PerformanceReportModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPerformanceReportSummary.mockResolvedValue(buildSummary());
    mocks.downloadPerformanceReportPptx.mockResolvedValue(new Blob(['pptx-content']));
  });

  it('renders executive slides using NKP Akhir Sebelum Koreksi, omits NHK/NKO, and triggers PDF print & PPTX download', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-pptx');
    URL.revokeObjectURL = vi.fn();

    try {
      render(
        <PerformanceReportModal
          unitEselonII={[]}
          unitEselonIII={[]}
          unitEselonIV={[]}
          eselons={[]}
          period="Q3-2026"
          onClose={vi.fn()}
        />,
      );

      const dialog = await screen.findByRole('dialog');
      expect(await within(dialog).findAllByText('Laporan Penilaian Kinerja Q3 2026')).toHaveLength(2);
      expect(within(dialog).getByText('DJPb')).toBeInTheDocument();
      expect(within(dialog).getByText('All')).toBeInTheDocument();
      expect(within(dialog).getByText(/Rata-rata NKP Akhir Sebelum Koreksi/i)).toBeInTheDocument();
      expect(within(dialog).queryByText(/NKP Perhitungan/i)).not.toBeInTheDocument();
      expect(within(dialog).queryByText(/\bNHK\b/i)).not.toBeInTheDocument();
      expect(within(dialog).queryByText(/\bNKO\b/i)).not.toBeInTheDocument();
      expect(within(dialog).getAllByText('Visitor Kinerja')).toHaveLength(2);

      await user.click(within(dialog).getByRole('button', { name: 'Simpan / Cetak PDF' }));
      expect(printSpy).toHaveBeenCalledTimes(1);

      await user.click(within(dialog).getByRole('button', { name: 'Unduh PPTX' }));
      expect(mocks.downloadPerformanceReportPptx).toHaveBeenCalledWith(
        [],
        [],
        'Q3-2026',
        [],
        [],
      );
    } finally {
      printSpy.mockRestore();
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  it('shows Custom pill and numbered appendix slide when multiple Unit Eselon II are filtered', async () => {
    mocks.getPerformanceReportSummary.mockResolvedValue(
      buildSummary({
        unit_eselon_ii_filter: ['Direktorat A', 'Kanwil DJPb Prov. Bali'],
        unit_label: 'Custom',
        has_custom_units: true,
      }),
    );

    render(
      <PerformanceReportModal
        unitEselonII={['Direktorat A', 'Kanwil DJPb Prov. Bali']}
        unitEselonIII={[]}
        unitEselonIV={[]}
        eselons={[]}
        period="Q3-2026"
        onClose={vi.fn()}
      />,
    );

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Custom')).toBeInTheDocument();
    expect(within(dialog).getByText(/Daftar Unit Eselon II Terpilih \(2 Unit\)/i)).toBeInTheDocument();
    expect(within(dialog).getByText('Direktorat A')).toBeInTheDocument();
    expect(within(dialog).getByText('Kanwil DJPb Prov. Bali')).toBeInTheDocument();
  });
});
