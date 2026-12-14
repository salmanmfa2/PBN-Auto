import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppToolbar } from '../../AppToolbar';
import { ChatWidget } from '../../ChatWidget';
import { FeedbackWidget } from '../../FeedbackWidget';
import { DesktopOptimalWarning } from '../DesktopOptimalWarning';
import { TouchMapGuard } from '../TouchMapGuard';

const apiMocks = vi.hoisted(() => ({
  getThemePreference: vi.fn(),
  updateThemePreference: vi.fn(),
  getLandingUiPreference: vi.fn(),
  updateLandingUiPreference: vi.fn(),
  testApiConnections: vi.fn(),
  refreshSession: vi.fn(),
  sendChatMessage: vi.fn(),
  submitUserFeedback: vi.fn(),
}));

const authState = {
  mode: 'user' as const,
  user: {
    user: 'alice',
    name: 'Alice Wijaya',
    auth_level: 3 as const,
    is_active: true,
    created_at: '2026-01-01',
  },
  logout: vi.fn(),
};

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => authState,
}));

vi.mock('../../../services/api', () => ({
  AUTH_TOKEN_STORAGE_KEY: 'pbn.auth.token',
  AUTH_SESSION_EXPIRATION_STORAGE_KEY: 'pbn.auth.expires_at',
  AUTH_SESSION_EXPIRED_EVENT: 'pbn-auth-session-expired',
  getThemePreference: apiMocks.getThemePreference,
  updateThemePreference: apiMocks.updateThemePreference,
  getLandingUiPreference: apiMocks.getLandingUiPreference,
  updateLandingUiPreference: apiMocks.updateLandingUiPreference,
  testApiConnections: apiMocks.testApiConnections,
  refreshSession: apiMocks.refreshSession,
  sendChatMessage: apiMocks.sendChatMessage,
  submitUserFeedback: apiMocks.submitUserFeedback,
}));

function makeFakeJwt(expSecondsFromNow: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }),
  );
  return `${header}.${payload}.sig`;
}

function stubMobileViewport() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(max-width: 767px)' || query === '(pointer: coarse)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('Mobile shell & shared primitives (< 768px)', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    stubMobileViewport();
    HTMLElement.prototype.scrollTo = vi.fn();
    window.localStorage.setItem('pbn.auth.token', makeFakeJwt(1800));
    apiMocks.getThemePreference.mockResolvedValue('default');
    apiMocks.updateThemePreference.mockResolvedValue('light');
    apiMocks.getLandingUiPreference.mockResolvedValue('legacy');
    apiMocks.updateLandingUiPreference.mockResolvedValue('legacy');
    apiMocks.testApiConnections.mockResolvedValue([]);
    apiMocks.refreshSession.mockResolvedValue({
      token: makeFakeJwt(3600),
      mode: 'user',
      user: authState.user,
      expires_at: new Date(Date.now() + 3600_000).toISOString(),
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('renders MobileTopBar without floating capsule, refreshes session, switches theme in drawer, and closes on Escape', async () => {
    const user = userEvent.setup();
    const onOpenChat = vi.fn();
    const onOpenFeedback = vi.fn();

    render(
      <MemoryRouter initialEntries={['/insights']}>
        <AppToolbar onOpenChat={onOpenChat} onOpenFeedback={onOpenFeedback} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Insight Hub')).toBeInTheDocument();
    expect(screen.queryByText('Waktu · WIB')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Perbarui sesi' }));
    expect(apiMocks.refreshSession).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Buka AI Chat' }));
    expect(onOpenChat).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Buka menu akun dan alat' }));
    expect(screen.getByRole('dialog', { name: 'Menu akun dan pengaturan' })).toBeInTheDocument();
    expect(screen.getByText('Alice Wijaya')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Light' }));
    expect(apiMocks.updateThemePreference).toHaveBeenCalledWith('light');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Menu akun dan pengaturan' })).not.toBeInTheDocument();
  });

  it('hides floating Chat and Feedback FABs on mobile and renders both inside sheets when open', () => {
    const { rerender } = render(
      <>
        <ChatWidget isOpen={false} onOpen={vi.fn()} onClose={vi.fn()} />
        <FeedbackWidget isOpen={false} onOpen={vi.fn()} onClose={vi.fn()} />
      </>,
    );

    expect(screen.queryByRole('button', { name: 'Open AI chat' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Kirim feedback' })).not.toBeInTheDocument();

    rerender(
      <>
        <ChatWidget isOpen={true} onOpen={vi.fn()} onClose={vi.fn()} />
        <FeedbackWidget isOpen={true} onOpen={vi.fn()} onClose={vi.fn()} />
      </>,
    );

    expect(screen.getByText('PBN Auto Assistant')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Kirim Feedback' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open AI chat' })).not.toBeInTheDocument();
  });

  it('toggles TouchMapGuard interaction overlay and handles DesktopOptimalWarning buttons', async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    const onGoHome = vi.fn();
    const onZoomIn = vi.fn();

    function MapGuardHarness() {
      const [interactive, setInteractive] = useState(false);
      return (
        <TouchMapGuard
          isMobile={true}
          isInteractive={interactive}
          onToggleInteractive={() => setInteractive((v) => !v)}
          onZoomIn={onZoomIn}
        >
          <div data-testid="mock-map-canvas" />
        </TouchMapGuard>
      );
    }

    render(
      <>
        <MapGuardHarness />
        <DesktopOptimalWarning
          moduleName="PBN Analytics"
          onContinue={onContinue}
          onGoHome={onGoHome}
        />
      </>,
    );

    expect(screen.getByText('PBN Analytics: Optimal di Desktop')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lanjutkan Tetap di Mobile' }));
    await user.click(screen.getByRole('button', { name: 'Kembali ke Beranda' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onGoHome).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Aktifkan Geser/Zoom Peta' }));
    expect(screen.getByRole('button', { name: 'Kunci Peta' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Perbesar peta' }));
    expect(onZoomIn).toHaveBeenCalledTimes(1);
  });
});
