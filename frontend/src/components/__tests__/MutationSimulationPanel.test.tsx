import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MutationSimulationPanel } from '../insight/MutationSimulationPanel';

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

vi.mock('../../services/api', () => ({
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
    incoming_total: 0,
    outgoing_total: 1,
    incoming_staff: 0,
    outgoing_staff: 1,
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
    incoming_total: 1,
    outgoing_total: 0,
    incoming_staff: 1,
    outgoing_staff: 0,
  },
];

const baseDetail = {
  id: 10,
  name: 'Mutasi Q2 2026',
  description: 'Skenario pemerataan',
  is_finalized: true,
  has_pending_changes: false,
  finalized_by: 'alice',
  finalized_at: '2026-04-01T00:00:00Z',
  created_by: 'alice',
  updated_by: 'alice',
  created_at: '2026-04-01T00:00:00Z',
  updated_at: '2026-04-01T00:00:00Z',
  effective_moves_count: 1,
  unresolved_count: 0,
  items: [
    {
      id: 101,
      simulation_id: 10,
      nip: '199001012015031001',
      employee_name: 'Budi Santoso',
      source_unit_name: 'Kanwil DJPb Prov. Aceh',
      target_unit_id: 2,
      target_unit_name: 'KPPN Banda Aceh',
      eselon_label: 'Pelaksana',
      is_staff: true,
      is_retiring_1y: false,
      found_in_source: true,
      is_same_unit: false,
      notes: 'Pemerataan',
      created_by: 'alice',
      created_at: '2026-04-01T00:00:00Z',
    },
  ],
  impacted_units: sampleImpactedUnits,
};

describe('MutationSimulationPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    mocks.upsertAbkMutationSimulationItem.mockResolvedValue({
      ...baseDetail,
      has_pending_changes: true,
    });
    mocks.bulkUpsertAbkMutationSimulationItems.mockResolvedValue({
      ...baseDetail,
      has_pending_changes: true,
    });
    mocks.importAbkMutationSimulationExcel.mockResolvedValue({
      mode: 'append',
      total_rows: 1,
      added_count: 1,
      updated_count: 0,
      skipped_count: 0,
      errors: [],
      simulation: {
        ...baseDetail,
        has_pending_changes: true,
      },
    });
    mocks.finalizeAbkMutationSimulation.mockResolvedValue(baseDetail);
  });

  it('switches tabs to display Impacted Units and Before/After Maps when finalized, and blocks map processing when draft-only', async () => {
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

    // Opening map tab while unfinalized shows guard message and does NOT render map SVGs
    await user.click(screen.getByRole('tab', { name: 'Peta Sebelum & Sesudah' }));
    expect(screen.getByText(/Peta Sebelum & Sesudah belum diproses/i)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Peta ABK Sebelum Simulasi Mutasi' })).not.toBeInTheDocument();

    // Finalize makes Ringkasan Dampak and Before/After maps active
    await user.click(screen.getByRole('button', { name: 'Finalisasi' }));
    await waitFor(() => {
      expect(mocks.finalizeAbkMutationSimulation).toHaveBeenCalledWith(10);
    });
    expect(screen.getByRole('img', { name: 'Peta ABK Sebelum Simulasi Mutasi' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Peta ABK Sesudah Simulasi Mutasi' })).toBeInTheDocument();

    // Switch to Ringkasan Dampak tab
    await user.click(screen.getByRole('tab', { name: /Ringkasan Dampak/i }));
    expect(screen.getByText('70.0% (-6)')).toBeInTheDocument();
    expect(screen.getByText('75.0% (-5)')).toBeInTheDocument();
  });

  it('opens Tambah Manual with searchable Unit Tujuan + multi-employee staging and Upload Excel popup', async () => {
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

    // Open Tambah Manual popup
    await user.click(screen.getByRole('button', { name: '+ Tambah Manual' }));
    await user.type(screen.getByPlaceholderText(/Ketik kata kunci lalu tekan Cari/i), 'Andi');
    // Search does not fire automatically on typing
    expect(mocks.searchAbkMutationEmployees).not.toHaveBeenCalled();

    // Click explicit Cari button
    await user.click(screen.getByRole('button', { name: 'Cari' }));
    expect(await screen.findByText('Andi Wijaya')).toBeInTheDocument();

    await user.click(screen.getByText('Andi Wijaya'));

    // Searchable Unit Tujuan combobox: type to filter and pick Kanwil DJPb Prov. Aceh
    const unitInput = screen.getByRole('combobox', { name: 'Unit Tujuan' });
    await user.type(unitInput, 'Kanwil');
    await user.click(screen.getByRole('button', { name: /Kanwil DJPb Prov\. Aceh/i }));

    // Stage employee into Antrean Mutasi
    await user.click(screen.getByRole('button', { name: '+ Tambah ke Antrean' }));
    expect(screen.getByText('Antrean Mutasi (1)')).toBeInTheDocument();

    // Submit staged queue via bulk endpoint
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

    // Open Upload Excel popup
    await user.click(screen.getByRole('button', { name: 'Upload Excel' }));
    const file = new File(['dummy'], 'mutasi.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const input = screen.getByLabelText('Upload file Excel simulasi mutasi');
    await user.upload(input, file);

    await waitFor(() => {
      expect(mocks.importAbkMutationSimulationExcel).toHaveBeenCalledWith(10, file, 'append');
    });
    expect(await screen.findByText(/\+1 baru/i)).toBeInTheDocument();
  });
});
