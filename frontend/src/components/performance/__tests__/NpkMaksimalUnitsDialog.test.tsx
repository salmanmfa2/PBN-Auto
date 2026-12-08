import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NpkMaksimalUnitsDialog } from '../NpkMaksimalUnitsDialog';

const units = [
  { label: 'Unit A', employee_count: 10, npk_maksimal_count: 5, npk_maksimal_percentage: 50 },
  { label: 'Unit B', employee_count: 10, npk_maksimal_count: 4, npk_maksimal_percentage: 40 },
  { label: 'Unit C', employee_count: 10, npk_maksimal_count: 3, npk_maksimal_percentage: 30 },
  { label: 'Unit D', employee_count: 10, npk_maksimal_count: 2, npk_maksimal_percentage: 20 },
  { label: 'Unit E', employee_count: 10, npk_maksimal_count: 1, npk_maksimal_percentage: 10 },
  { label: 'Unit F', employee_count: 20, npk_maksimal_count: 1, npk_maksimal_percentage: 5 },
  { label: 'Unit G', employee_count: 10, npk_maksimal_count: 0, npk_maksimal_percentage: 0 },
];

describe('NpkMaksimalUnitsDialog', () => {
  it('shows the five highest units and excludes the sixth', () => {
    render(
      <NpkMaksimalUnitsDialog units={units} period="Q3-2026" onClose={vi.fn()} />,
    );

    const dialog = screen.getByRole('dialog', { name: /Peringkat NPK Maksimal/ });
    const topSection = within(dialog).getByText('Top 5 Unit').closest('section');
    expect(topSection).not.toBeNull();
    expect(within(topSection!).getByText('Unit A')).toBeInTheDocument();
    expect(within(topSection!).getByText('Unit E')).toBeInTheDocument();
    expect(within(topSection!).queryByText('Unit F')).not.toBeInTheDocument();
  });

  it('shows the five lowest non-zero units and excludes 0% units', () => {
    render(
      <NpkMaksimalUnitsDialog units={units} period="Q3-2026" onClose={vi.fn()} />,
    );

    const dialog = screen.getByRole('dialog', { name: /Peringkat NPK Maksimal/ });
    const lowestSection = within(dialog).getByText('Lowest 5 Unit').closest('section');
    expect(lowestSection).not.toBeNull();
    expect(within(lowestSection!).getByText('Unit F')).toBeInTheDocument();
    expect(within(lowestSection!).getByText('Unit B')).toBeInTheDocument();
    expect(within(lowestSection!).queryByText('Unit A')).not.toBeInTheDocument();
    expect(within(lowestSection!).queryByText('Unit G')).not.toBeInTheDocument();
  });

  it('shortens Kanwil names like the overview chart and keeps the full name as a tooltip', () => {
    const fullName =
      'Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi Jawa Barat';
    render(
      <NpkMaksimalUnitsDialog
        units={[
          {
            label: fullName,
            employee_count: 10,
            npk_maksimal_count: 5,
            npk_maksimal_percentage: 50,
          },
        ]}
        period="Q3-2026"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getAllByText('Jawa Barat').length).toBeGreaterThan(0);
    expect(screen.getAllByTitle(fullName).length).toBeGreaterThan(0);
  });
});
