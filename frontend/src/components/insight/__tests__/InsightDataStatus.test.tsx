import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  InsightRefreshBar,
  InsightStaleOverlay,
} from '../InsightDataStatus';

describe('InsightDataStatus', () => {
  it('announces an in-progress recalculation with a progress bar', () => {
    render(<InsightRefreshBar />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Menghitung ulang Insight Hub…');
    expect(status).toHaveTextContent('filter sebelumnya');
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('marks stale content with an accessible overlay label', () => {
    render(<InsightStaleOverlay label="Memperbarui data Insight Hub…" />);

    expect(screen.getByRole('status')).toHaveAttribute(
      'aria-label',
      'Memperbarui data Insight Hub…',
    );
  });
});
