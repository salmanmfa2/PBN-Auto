import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LandingPage from '../../../pages/LandingPage';

vi.mock('../../../services/api', () => ({
  getPltPlhNotifications: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    mode: 'user',
    isLoading: false,
    user: { user: 'tester', name: 'Budi', auth_level: 3 },
  }),
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    isLoading: false,
    error: null,
    canView: () => true,
    canEdit: () => true,
    showNoAuth: vi.fn(),
    reload: vi.fn(),
  }),
}));

describe('LandingPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders unified modules in both legacy and alternative modes and filters by search', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <MemoryRouter>
        <LandingPage mode="legacy" />
      </MemoryRouter>,
    );

    expect(screen.getByText('Budi')).toBeInTheDocument();
    expect(screen.getByText('Insight Hub')).toBeInTheDocument();
    expect(screen.getByText('PBN Analytics')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/cari modul/i);
    await user.type(searchInput, 'Insight Hub');

    expect(screen.getByText('Insight Hub')).toBeInTheDocument();
    expect(screen.queryByText('PBN Analytics')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <LandingPage mode="alternative" />
      </MemoryRouter>,
    );
    expect(screen.getByText('Insight Hub')).toBeInTheDocument();
  });

  it('opens the v2.0 roadmap dialog when clicking a placeholder module', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LandingPage mode="alternative" />
      </MemoryRouter>,
    );

    await user.click(screen.getByText('Simulasi Mutasi'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/direncanakan rilis v2\.0/i)).toBeInTheDocument();
  });
});
