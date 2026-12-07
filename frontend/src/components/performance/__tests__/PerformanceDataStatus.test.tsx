import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  PerformanceRefreshBar,
  PerformanceStaleOverlay,
} from '../PerformanceDataStatus';

describe('PerformanceDataStatus', () => {
  it('announces an in-progress recalculation with a progress bar', () => {
    render(
      <PerformanceRefreshBar
        title="Menghitung ulang Analisis Kinerja…"
        detail="Data di bawah masih berasal dari filter sebelumnya."
      />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Menghitung ulang Analisis Kinerja…');
    expect(status).toHaveTextContent('filter sebelumnya');
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('marks stale content with an accessible overlay label', () => {
    render(<PerformanceStaleOverlay label="Menghitung ulang data…" />);

    expect(screen.getByRole('status')).toHaveAttribute(
      'aria-label',
      'Menghitung ulang data…',
    );
    expect(screen.getByText('Menghitung ulang data…')).toBeInTheDocument();
  });
});
