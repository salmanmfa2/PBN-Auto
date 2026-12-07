import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppToolbar } from '../AppToolbar';

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    mode: 'guest',
    user: null,
    logout: vi.fn(),
  }),
}));

vi.mock('../../services/api', () => ({
  AUTH_TOKEN_STORAGE_KEY: 'pbn.auth.token',
  getThemePreference: vi.fn().mockResolvedValue('default'),
  updateThemePreference: vi.fn().mockResolvedValue('default'),
  updateLandingUiPreference: vi.fn().mockResolvedValue('legacy'),
  testApiConnections: vi.fn().mockResolvedValue([]),
  refreshSession: vi.fn(),
}));

describe('AppToolbar', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('supports both partial extra-tools toggle and total hide to right-edge arrow', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AppToolbar />
      </MemoryRouter>,
    );

    expect(screen.getByText('Waktu · WIB')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show extra toolbar tools' }));
    expect(screen.getByRole('group', { name: 'Extra toolbar tools' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hide extra toolbar tools' }));
    expect(screen.queryByRole('group', { name: 'Extra toolbar tools' })).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Sembunyikan seluruh toolbar ke tepi kanan' }),
    );
    expect(screen.queryByText('Waktu · WIB')).not.toBeInTheDocument();

    const restoreButton = screen.getByRole('button', { name: 'Tampilkan toolbar' });
    await user.click(restoreButton);
    expect(screen.getByText('Waktu · WIB')).toBeInTheDocument();
  });
});
