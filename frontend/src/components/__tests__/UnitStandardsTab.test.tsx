import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnitStandardsTab } from '../admin/UnitStandardsTab';

const mocks = vi.hoisted(() => ({
  listUnitStandards: vi.fn(),
  bulkUpdateUnitStandards: vi.fn(),
}));

vi.mock('../../services/api', () => ({
  listUnitStandards: mocks.listUnitStandards,
  bulkUpdateUnitStandards: mocks.bulkUpdateUnitStandards,
}));

const sampleUnits = [
  {
    id: 1,
    unit_name: 'Kanwil DJPb Prov. Aceh',
    kode_unit: 'W1',
    nomenklatur: 'KANWIL ACEH',
    unit_type: 'Kantor Wilayah',
    kelas: null,
    provinsi: 'Aceh',
    region: 'Sumatera',
    latitude: 5.5,
    longitude: 95.3,
    total_standard: 40,
    staff_standard: 25,
    zona: 'Perintis' as const,
    is_active: true,
    updated_by: 'admin',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 2,
    unit_name: 'KPPN Jakarta I',
    kode_unit: 'K1',
    nomenklatur: 'KPPN JKT I',
    unit_type: 'KPPN',
    kelas: 'A1',
    provinsi: 'DKI Jakarta',
    region: 'Jawa',
    latitude: -6.2,
    longitude: 106.8,
    total_standard: 30,
    staff_standard: 20,
    zona: null,
    is_active: true,
    updated_by: null,
    updated_at: null,
  },
];

describe('UnitStandardsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listUnitStandards.mockResolvedValue({
      units: sampleUnits,
      total_units: 2,
      configured_units: 2,
    });
    mocks.bulkUpdateUnitStandards.mockResolvedValue({
      units: [
        sampleUnits[0],
        { ...sampleUnits[1], zona: 'Strategis' },
      ],
      total_units: 2,
      configured_units: 2,
    });
  });

  it('filters by Zona and saves updated Zona selection via bulkUpdateUnitStandards', async () => {
    const user = userEvent.setup();
    render(<UnitStandardsTab canEdit={true} />);

    expect(await screen.findByText('Kanwil DJPb Prov. Aceh')).toBeInTheDocument();
    expect(screen.getByText('KPPN Jakarta I')).toBeInTheDocument();

    // Filter by Perintis
    await user.selectOptions(screen.getByLabelText('Filter zona unit'), 'Perintis');
    expect(screen.getByText('Kanwil DJPb Prov. Aceh')).toBeInTheDocument();
    expect(screen.queryByText('KPPN Jakarta I')).not.toBeInTheDocument();

    // Reset filter and edit KPPN Jakarta I zona to Strategis
    await user.selectOptions(screen.getByLabelText('Filter zona unit'), 'all');
    await user.selectOptions(screen.getByLabelText('Zona KPPN Jakarta I'), 'Strategis');
    await user.click(screen.getByRole('button', { name: 'Simpan (1)' }));

    await waitFor(() => {
      expect(mocks.bulkUpdateUnitStandards).toHaveBeenCalledWith([
        {
          id: 2,
          total_standard: 30,
          staff_standard: 20,
          zona: 'Strategis',
        },
      ]);
    });
  });
});
