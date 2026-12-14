import type { ComponentProps } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmployeeRosterToolbar } from '../components/EmployeeRosterToolbar';

type ToolbarProps = ComponentProps<typeof EmployeeRosterToolbar>;

function makeProps(overrides: Partial<ToolbarProps> = {}): ToolbarProps {
  return {
    search: '',
    onSearchChange: vi.fn(),
    canEdit: true,
    hasPeriod: true,
    isLoading: false,
    hasActiveFilters: false,
    isLiteView: false,
    isCorrectionLogOpen: false,
    isBatchBusy: false,
    isRestoreBusy: false,
    isResyncBusy: false,
    isExporting: false,
    onAdd: vi.fn(),
    onBatchCorrection: vi.fn(),
    onCorrectionLog: vi.fn(),
    onRestoreFormulas: vi.fn(),
    onResync: vi.fn(),
    onToggleLiteView: vi.fn(),
    onResetColumnWidths: vi.fn(),
    onClearFilters: vi.fn(),
    onWildcardCompare: vi.fn(),
    onExport: vi.fn(),
    ...overrides,
  };
}

function buttonLabels(group: HTMLElement) {
  return within(group)
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim());
}

describe('EmployeeRosterToolbar', () => {
  it('places editor actions in one row before the view and export tools', () => {
    render(<EmployeeRosterToolbar {...makeProps()} />);

    const dataGroup = screen.getByRole('group', { name: 'Aksi pengelolaan pegawai' });
    const viewGroup = screen.getByRole('group', { name: 'Tampilan dan ekspor pegawai' });

    expect(buttonLabels(dataGroup)).toEqual([
      'Tambah Pegawai',
      'Batch input koreksi',
      'Buka Koreksi Edit Log',
      'Resync Skor',
      'Pulihkan Formula Asli',
    ]);
    expect(buttonLabels(viewGroup)).toEqual([
      'Lite View',
      'Atur ulang lebar kolom daftar pegawai',
      'Bersihkan pencarian dan filter',
      'Wildcard Compare',
      'Unduh daftar pegawai sebagai Excel',
    ]);
    expect(
      dataGroup.compareDocumentPosition(viewGroup) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('hides editor actions for non-editors and keeps the view tools', () => {
    render(<EmployeeRosterToolbar {...makeProps({ canEdit: false })} />);

    expect(screen.queryByRole('group', { name: 'Aksi pengelolaan pegawai' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tambah Pegawai' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lite View' })).toBeInTheDocument();
  });

  it('locks period-dependent actions until a period is loaded', () => {
    render(<EmployeeRosterToolbar {...makeProps({ hasPeriod: false })} />);

    for (const name of [
      'Tambah Pegawai',
      'Batch input koreksi',
      'Resync Skor',
      'Pulihkan Formula Asli',
      'Wildcard Compare',
      'Unduh daftar pegawai sebagai Excel',
    ]) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
    expect(screen.getByRole('button', { name: 'Lite View' })).toBeEnabled();
  });

  it('reflects the Lite View state and forwards search and toolbar actions', async () => {
    const user = userEvent.setup();
    const props = makeProps({ isLiteView: true });
    render(<EmployeeRosterToolbar {...props} />);

    expect(screen.getByRole('button', { name: 'Lite View' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Bersihkan pencarian dan filter' })).toBeDisabled();

    await user.type(screen.getByRole('searchbox', { name: 'Cari Nama atau NIP' }), 'B');
    await user.click(screen.getByRole('button', { name: 'Lite View' }));
    await user.click(screen.getByRole('button', { name: 'Wildcard Compare' }));

    expect(props.onSearchChange).toHaveBeenCalledWith('B');
    expect(props.onToggleLiteView).toHaveBeenCalledTimes(1);
    expect(props.onWildcardCompare).toHaveBeenCalledTimes(1);
  });
});
