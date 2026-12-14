import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import InsightHubPage from '../../pages/InsightHubPage';

const mocks = vi.hoisted(() => ({
  getPbnOpenDatabaseDashboard: vi.fn(),
  currentAuthLevel: null as null | 1 | 2 | 3 | 4 | 5,
}));

vi.mock('../../services/api', () => ({
  getPbnOpenDatabaseDashboard: mocks.getPbnOpenDatabaseDashboard,
}));

vi.mock('../../services/insightCache', () => ({
  buildFilterCacheKey: () => 'dashboard:test',
  readInsightCache: vi.fn().mockResolvedValue(null),
  writeInsightCache: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mocks.currentAuthLevel === null
      ? null
      : {
          user: `user${mocks.currentAuthLevel}`,
          name: `User ${mocks.currentAuthLevel}`,
          auth_level: mocks.currentAuthLevel,
          is_active: true,
          created_at: '2026-01-01',
        },
  }),
}));

vi.mock('../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    canEdit: () => mocks.currentAuthLevel !== 5,
  }),
}));

const sampleDashboard = {
  dataset_id: 'pbncleaner.fetch_pbnopen',
  sheet_name: 'fetch_pbnopen',
  total_employees: 10,
  retirement_count: 1,
  retirement_forecast: [],
  rotation_count: 2,
  tenure_distribution: [],
  sex_distribution: [{ label: 'M', count: 6, percentage: 60 }, { label: 'F', count: 4, percentage: 40 }],
  age_group_distribution: [{ label: '31 - 40 Th', count: 10, percentage: 100 }],
  region_distribution: [{ label: 'Jawa', count: 10, percentage: 100 }],
  education_level_distribution: [{ label: 'S1', count: 10, percentage: 100 }],
  education_group_distribution: [{ label: 'Ekonomi', count: 10, percentage: 100 }],
  unit_distribution: [{ label: 'Kanwil Jabar', count: 10, percentage: 100 }],
  religion_distribution: [{ label: 'Islam', count: 10, percentage: 100 }],
  available_filters: {
    age: { min: 25, max: 55 },
    tenure: { min: 1, max: 10 },
    eselon: ['Pelaksana'],
    education: ['S1'],
    region: ['Jawa'],
    unit: ['Kanwil Jabar'],
    rumpun: ['Ekonomi'],
    zona: ['Perintis', 'Berkembang', 'Mapan', 'Strategis', 'Belum Diatur'],
    unit_region: ['Jawa', 'Sumatera'],
  },
};

describe('InsightHubPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentAuthLevel = null;
    mocks.getPbnOpenDatabaseDashboard.mockResolvedValue(sampleDashboard);
  });

  it('hides Download Data tab for Guest, Level 1, and Visitor, and shows it for Level 2+', async () => {
    for (const deniedLevel of [null, 1, 5] as const) {
      mocks.currentAuthLevel = deniedLevel;
      const { unmount } = render(
        <MemoryRouter>
          <InsightHubPage source="database" />
        </MemoryRouter>,
      );

      await screen.findByRole('tab', { name: 'Overview' });
      expect(screen.queryByRole('tab', { name: 'Download Data' })).not.toBeInTheDocument();
      unmount();
    }

    for (const allowedLevel of [2, 3] as const) {
      mocks.currentAuthLevel = allowedLevel;
      const { unmount } = render(
        <MemoryRouter>
          <InsightHubPage source="database" />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('tab', { name: 'Download Data' })).toBeInTheDocument();
      unmount();
    }
  });

  it('provides Zona Unit checkbox filter in sidebar and passes selected zona in API filters', async () => {
    const user = userEvent.setup();
    mocks.currentAuthLevel = 2;

    render(
      <MemoryRouter>
        <InsightHubPage source="database" />
      </MemoryRouter>,
    );

    const perintisCheckbox = await screen.findByRole('checkbox', { name: 'Perintis' });
    await user.click(perintisCheckbox);

    await waitFor(() => {
      expect(mocks.getPbnOpenDatabaseDashboard).toHaveBeenLastCalledWith(
        expect.objectContaining({
          zona: ['Perintis'],
        }),
      );
    });

    expect(screen.getByRole('button', { name: /Zona: Perintis/i })).toBeInTheDocument();
  });

  it('provides Region Unit checkbox filter in sidebar and passes selected unit_region in API filters', async () => {
    const user = userEvent.setup();
    mocks.currentAuthLevel = 2;

    render(
      <MemoryRouter>
        <InsightHubPage source="database" />
      </MemoryRouter>,
    );

    const sumateraCheckbox = await screen.findByRole('checkbox', { name: 'Sumatera' });
    await user.click(sumateraCheckbox);

    await waitFor(() => {
      expect(mocks.getPbnOpenDatabaseDashboard).toHaveBeenLastCalledWith(
        expect.objectContaining({
          unit_region: ['Sumatera'],
        }),
      );
    });

    expect(screen.getByRole('button', { name: /Region Unit: Sumatera/i })).toBeInTheDocument();
  });

  it('shows a stale-data indicator while a filter refresh is in flight', async () => {
    const user = userEvent.setup();
    mocks.currentAuthLevel = 2;
    let resolveRefresh: ((value: typeof sampleDashboard) => void) | undefined;
    const pendingRefresh = new Promise<typeof sampleDashboard>((resolve) => {
      resolveRefresh = resolve;
    });
    mocks.getPbnOpenDatabaseDashboard
      .mockResolvedValueOnce(sampleDashboard)
      .mockReturnValueOnce(pendingRefresh);

    render(
      <MemoryRouter>
        <InsightHubPage source="database" />
      </MemoryRouter>,
    );

    const perintisCheckbox = await screen.findByRole('checkbox', { name: 'Perintis' });
    await user.click(perintisCheckbox);

    expect(
      await screen.findByText('Menghitung ulang Insight Hub…'),
    ).toBeInTheDocument();
    expect(screen.getByText('Memperbarui data…')).toBeInTheDocument();

    await act(async () => {
      resolveRefresh?.(sampleDashboard);
      await pendingRefresh;
    });

    await waitFor(() => {
      expect(
        screen.queryByText('Menghitung ulang Insight Hub…'),
      ).not.toBeInTheDocument();
    });
  });
});
