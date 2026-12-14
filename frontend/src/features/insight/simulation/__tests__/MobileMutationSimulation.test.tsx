import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MutationSimulationPanel } from '../../../../components/insight/MutationSimulationPanel';

const mocks = vi.hoisted(() => ({
  listAbkMutationSimulations: vi.fn(),
  createAbkMutationSimulation: vi.fn(),
  updateAbkMutationSimulation: vi.fn(),
  deleteAbkMutationSimulation: vi.fn(),
  finalizeAbkMutationSimulation: vi.fn(),
  revertAbkMutationSimulation: vi.fn(),
  getAbkMutationSimulationDetail: vi.fn(),
  searchAbkMutationEmployees: vi.fn(),
  upsertAbkMutationSimulationItem: vi.fn(),
  bulkUpsertAbkMutationSimulationItems: vi.fn(),
  deleteAbkMutationSimulationItem: vi.fn(),
  downloadAbkMutationSimulationTemplate: vi.fn(),
  importAbkMutationSimulationExcel: vi.fn(),
}));

vi.mock('../../../../services/api', () => ({
  listAbkMutationSimulations: mocks.listAbkMutationSimulations,
  createAbkMutationSimulation: mocks.createAbkMutationSimulation,
  updateAbkMutationSimulation: mocks.updateAbkMutationSimulation,
  deleteAbkMutationSimulation: mocks.deleteAbkMutationSimulation,
  finalizeAbkMutationSimulation: mocks.finalizeAbkMutationSimulation,
  revertAbkMutationSimulation: mocks.revertAbkMutationSimulation,
  getAbkMutationSimulationDetail: mocks.getAbkMutationSimulationDetail,
  searchAbkMutationEmployees: mocks.searchAbkMutationEmployees,
  upsertAbkMutationSimulationItem: mocks.upsertAbkMutationSimulationItem,
  bulkUpsertAbkMutationSimulationItems: mocks.bulkUpsertAbkMutationSimulationItems,
  deleteAbkMutationSimulationItem: mocks.deleteAbkMutationSimulationItem,
  downloadAbkMutationSimulationTemplate: mocks.downloadAbkMutationSimulationTemplate,
  importAbkMutationSimulationExcel: mocks.importAbkMutationSimulationExcel,
}));

const sampleUnits = [
  {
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
    total_standard: 20,
    total_fulfillment_pct: 100,
    staff_bezetting: 10,
    staff_standard: 10,
    staff_fulfillment_pct: 100,
    retiring_1y_total: 1,
    retiring_1y_staff: 0,
    is_active: true,
  },
  {
    id: 2,
    unit_name: 'KPPN Banda Aceh',
    kode_unit: 'K1',
    unit_type: 'KPPN',
    kelas: 'KPPN Tipe A1',
    provinsi: 'Aceh',
    region: 'Sumatera',
    latitude: 5.55,
    longitude: 95.32,
    total_bezetting: 14,
    total_standard: 20,
    total_fulfillment_pct: 70,
    staff_bezetting: 8,
    staff_standard: 10,
    staff_fulfillment_pct: 80,
    retiring_1y_total: 0,
    retiring_1y_staff: 0,
    is_active: true,
  },
];

const sampleImpactedUnits = [
  {
    unit_id: 1,
    unit_name: 'Kanwil DJPb Prov. Aceh',
    kode_unit: 'W1',
    unit_type: 'Kantor Wilayah',
    kelas: null,
    provinsi: 'Aceh',
    region: 'Sumatera',
    is_active: true,
    total_standard: 20,
    staff_standard: 10,
    before_total_bezetting: 20,
    after_total_bezetting: 19,
    before_staff_bezetting: 10,
    after_staff_bezetting: 9,
    before_retiring_1y_total: 1,
    after_retiring_1y_total: 1,
    before_retiring_1y_staff: 0,
    after_retiring_1y_staff: 0,
  },
  {
    unit_id: 2,
    unit_name: 'KPPN Banda Aceh',
    kode_unit: 'K1',
    unit_type: 'KPPN',
    kelas: 'KPPN Tipe A1',
    provinsi: 'Aceh',
    region: 'Sumatera',
    is_active: true,
    total_standard: 20,
    staff_standard: 10,
    before_total_bezetting: 14,
    after_total_bezetting: 15,
    before_staff_bezetting: 8,
    after_staff_bezetting: 9,
    before_retiring_1y_total: 0,
    after_retiring_1y_total: 0,
    before_retiring_1y_staff: 0,
    after_retiring_1y_staff: 0,
  },
];

const baseDetail = {
  id: 10,
  name: 'Mutasi Q2 2026',
  description: 'Skenario pemerataan',
  item_count: 1,
  is_finalized: true,
  has_pending_changes: false,
  effective_moves_count: 1,
  finalized_by: 'alice',
  finalized_at: '2026-04-01T00:00:00Z',
  created_by: 'alice',
  updated_by: 'alice',
  created_at: '2026-04-01T00:00:00Z',
  updated_at: '2026-04-01T00:00:00Z',
  items: [
    {
      id: 101,
      nip: '198001012010011001',
      employee_name: 'Budi Santoso',
      eselon_label: 'Pelaksana',
      is_staff: true,
      is_retiring_1y: false,
      found_in_source: true,
      source_unit_name: 'Kanwil DJPb Prov. Aceh',
      source_unit_id: 1,
      target_unit_name: 'KPPN Banda Aceh',
      target_unit_id: 2,
      is_same_unit: false,
      notes: 'Pemerataan',
      created_by: 'alice',
      created_at: '2026-04-01T00:00:00Z',
    },
  ],
  impacted_units: sampleImpactedUnits,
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

describe('Mobile Simulasi Mutasi (< 768px)', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    vi.clearAllMocks();
    stubMobileViewport();
    mocks.listAbkMutationSimulations.mockResolvedValue({
      simulations: [
        {
          id: 10,
          name: 'Mutasi Q2 2026',
          description: 'Skenario pemerataan',
          item_count: 1,
          is_finalized: true,
          has_pending_changes: false,
          finalized_by: 'alice',
          finalized_at: '2026-04-01T00:00:00Z',
          created_by: 'alice',
          updated_by: 'alice',
          created_at: '2026-04-01T00:00:00Z',
          updated_at: '2026-04-01T00:00:00Z',
        },
      ],
    });
    mocks.getAbkMutationSimulationDetail.mockResolvedValue(baseDetail);
    mocks.searchAbkMutationEmployees.mockResolvedValue({
      employees: [
        {
          nip: '199203032018011003',
          name: 'Andi Wijaya',
          unit_name: 'KPPN Banda Aceh',
          eselon_label: 'Pelaksana',
          is_staff: true,
          is_retiring_1y: false,
        },
      ],
    });
    mocks.bulkUpsertAbkMutationSimulationItems.mockResolvedValue({
      ...baseDetail,
      has_pending_changes: true,
    });
    mocks.finalizeAbkMutationSimulation.mockResolvedValue(baseDetail);
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('supports manual move sheet, searchable unit picker with ABK gap pill, queue staging, and bulk save', async () => {
    const user = userEvent.setup();

    render(
      <MutationSimulationPanel
        units={sampleUnits}
        provinces={null}
        mode="total"
        horizon="current"
        scheme="ideal_range"
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ubah Tujuan' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Tambah Mutasi' }));
    expect(screen.getByText('Tambah Mutasi Manual')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Cari pegawai mutasi' }), 'Andi');
    await user.click(screen.getByRole('button', { name: 'Cari' }));
    expect(await screen.findByText('Andi Wijaya')).toBeInTheDocument();

    await user.click(screen.getByText('Andi Wijaya'));
    await user.click(screen.getByRole('button', { name: /Ketuk untuk memilih unit tujuan/i }));

    expect(await screen.findByText('Pilih Unit Tujuan')).toBeInTheDocument();
    expect(screen.getByText(/20\/20 \(100%\)/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kanwil DJPb Prov\. Aceh/i }));
    await user.click(screen.getByRole('button', { name: '+ Antrean' }));
    expect(screen.getByRole('button', { name: 'Antrean (1)' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simpan ke Simulasi \(1\)/i }));
    await waitFor(() => {
      expect(mocks.bulkUpsertAbkMutationSimulationItems).toHaveBeenCalledWith(10, [
        {
          nip: '199203032018011003',
          target_unit_id: 1,
          notes: null,
        },
      ]);
    });
  });

  it('shows sticky Finalisasi on draft, mobile impact summary cards, and flips single-canvas Before/After map', async () => {
    const user = userEvent.setup();
    mocks.getAbkMutationSimulationDetail.mockResolvedValueOnce({
      ...baseDetail,
      is_finalized: false,
      has_pending_changes: true,
      finalized_by: null,
      finalized_at: null,
      impacted_units: [],
      effective_moves_count: 0,
    });

    render(
      <MutationSimulationPanel
        units={sampleUnits}
        provinces={null}
        mode="total"
        horizon="current"
        scheme="ideal_range"
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Finalisasi' }));
    await waitFor(() => {
      expect(mocks.finalizeAbkMutationSimulation).toHaveBeenCalledWith(10);
    });

    await user.click(screen.getByRole('tab', { name: /^Dampak/ }));
    expect(screen.getByText('Kanwil DJPb Prov. Aceh')).toBeInTheDocument();
    const filterStatusBtn = screen.getByRole('button', { name: /Hanya Status Berubah/i });
    await user.click(filterStatusBtn);
    expect(filterStatusBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('tab', { name: 'Peta' }));
    expect(screen.getByRole('img', { name: 'Peta ABK Sesudah Simulasi Mutasi' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sebelum Mutasi' }));
    expect(screen.getByRole('img', { name: 'Peta ABK Sebelum Simulasi Mutasi' })).toBeInTheDocument();
  });
});
