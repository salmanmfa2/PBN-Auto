import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminPage from '../../../pages/AdminPage';

const mocks = vi.hoisted(() => ({
  policies: [
    { menu_key: 'analytics', view_level: 1, edit_level: 2 },
    { menu_key: 'admin', view_level: 2, edit_level: 3 },
  ],
  listAdminUsers: vi.fn(),
  createAdminUser: vi.fn(),
  updateAdminUser: vi.fn(),
  deleteAdminUser: vi.fn(),
  listAdminFeedback: vi.fn(),
  deleteAdminFeedback: vi.fn(),
  clearAdminFeedback: vi.fn(),
  getPbnOpenDataSourceSyncStatus: vi.fn(),
  getDatabaseMaintenanceTargets: vi.fn(),
  updateMenuAccessSettings: vi.fn(),
  reloadMenuPolicies: vi.fn(),
  showNoAuth: vi.fn(),
}));

vi.mock('../../../services/api', () => ({
  listAdminUsers: mocks.listAdminUsers,
  createAdminUser: mocks.createAdminUser,
  updateAdminUser: mocks.updateAdminUser,
  deleteAdminUser: mocks.deleteAdminUser,
  listAdminFeedback: mocks.listAdminFeedback,
  deleteAdminFeedback: mocks.deleteAdminFeedback,
  clearAdminFeedback: mocks.clearAdminFeedback,
  getPbnOpenDataSourceSyncStatus: mocks.getPbnOpenDataSourceSyncStatus,
  getDatabaseMaintenanceTargets: mocks.getDatabaseMaintenanceTargets,
  updateMenuAccessSettings: mocks.updateMenuAccessSettings,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      user: 'god.admin',
      name: 'God Admin',
      auth_level: 4 as const,
      is_active: true,
      created_at: '2026-01-01',
    },
  }),
}));

vi.mock('../../../contexts/MenuAccessContext', () => ({
  useMenuAccess: () => ({
    policies: mocks.policies,
    isLoading: false,
    error: null,
    canView: () => true,
    canEdit: () => true,
    showNoAuth: mocks.showNoAuth,
    reload: mocks.reloadMenuPolicies,
  }),
}));

vi.mock('../../../hooks/useViewport', () => ({
  useViewport: () => ({ isMobile: false }),
}));

vi.mock('../../templates/TemplateStudioTab', () => ({
  TemplateStudioTab: () => <div>Template Studio Mock</div>,
}));

describe('AdminPage smoke tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listAdminUsers.mockResolvedValue([
      {
        user: 'budi',
        name: 'Budi Santoso',
        auth_level: 1,
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    ]);
    mocks.listAdminFeedback.mockResolvedValue([
      {
        id: 1,
        menu: 'PBN Analytics',
        feedback: 'Fitur ekspor sangat membantu',
        submitted_by: 'budi',
        created_at: '2026-02-01T10:00:00Z',
      },
    ]);
    mocks.getPbnOpenDataSourceSyncStatus.mockResolvedValue({
      last_synced_at: '2026-02-02T09:00:00Z',
      synced_by_user: 'god.admin',
      synced_by_name: 'God Admin',
    });
    mocks.getDatabaseMaintenanceTargets.mockResolvedValue([
      {
        key: 'fetch_pbnopen',
        label: 'fetch_pbnopen',
        table_name: 'fetch_pbnopen',
        operation: 'replace',
      },
    ]);
    mocks.reloadMenuPolicies.mockResolvedValue(undefined);
  });

  it('renders accounts, switches tabs (feedback, database modal, auth-menu), and filters users', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByText('Admin Console')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Cari username atau nama'), 'tidak-ada');
    expect(screen.getByText('Tidak ada akun yang cocok dengan filter saat ini.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset Filter' }));
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Feedback Pengguna/i }));
    expect(await screen.findByText('Fitur ekspor sangat membantu')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Database & Sync/i }));
    expect(await screen.findByText(/Employee Data Source & Pemeliharaan Tabel/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Database Management' }));
    expect(await screen.findByRole('dialog', { name: 'Database Management' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Database Management' })).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Set Auth Menu/i }));
    expect(await screen.findByText('analytics')).toBeInTheDocument();
  }, 15000);
});
