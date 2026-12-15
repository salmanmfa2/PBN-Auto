import type { AuthUser } from '../../../types';
import type { LandingUiMode } from '../../../utils/landingUi';
import type { ApiTestState } from '../utils/toolbarHelpers';
import { ToolbarActionButton } from './ToolbarActionButton';

interface ToolbarExtraToolsProps {
  landingUiMode: LandingUiMode;
  apiTestState: ApiTestState;
  user: AuthUser | null;
  onToggleLandingUi: () => void;
  onOpenPatchNotes: () => void;
  onOpenUnfixedNotes: () => void;
  onOpenGame: () => void;
  onRunApiTest: () => void;
  onOpenAdmin: () => void;
}

export function ToolbarExtraTools({
  landingUiMode,
  apiTestState,
  user,
  onToggleLandingUi,
  onOpenPatchNotes,
  onOpenUnfixedNotes,
  onOpenGame,
  onRunApiTest,
  onOpenAdmin,
}: ToolbarExtraToolsProps) {
  return (
    <div
      id="app-toolbar-extra-tools"
      className="flex items-center gap-1 border-l border-slate-700/80 pl-1.5"
      role="group"
      aria-label="Extra toolbar tools"
    >
      <ToolbarActionButton
        tooltip={landingUiMode === 'legacy' ? 'Tampilan Alternatif' : 'Legacy UI'}
        ariaLabel={
          landingUiMode === 'legacy'
            ? 'Gunakan tampilan landing page alternatif'
            : 'Kembali ke tampilan landing page Legacy UI'
        }
        tone={landingUiMode === 'alternative' ? 'emerald' : 'default'}
        onClick={onToggleLandingUi}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5.5A1.5 1.5 0 015.5 4h13A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5v-13zM4 9h16M9 9v11" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 13l2 2-2 2m3-2h3" />
        </svg>
      </ToolbarActionButton>

      <ToolbarActionButton
        tooltip="Patch Notes (v1.7.3)"
        ariaLabel="Buka Patch Notes"
        onClick={onOpenPatchNotes}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 3.75h7l4.25 4.5v12A.75.75 0 0117.5 21h-10a.75.75 0 01-.75-.75v-16A.75.75 0 017.5 3.5h6.25M14 3.75v4.5h4.25M9 12h6m-6 3.5h6" />
        </svg>
      </ToolbarActionButton>

      <ToolbarActionButton
        tooltip="Catatan Staging"
        ariaLabel="Buka catatan staging"
        tone="amber"
        onClick={onOpenUnfixedNotes}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4m0 4h.01M10.3 3.95L2.8 17a2 2 0 001.73 3h14.94a2 2 0 001.73-3l-7.5-13.05a2 2 0 00-3.4 0z" />
        </svg>
      </ToolbarActionButton>

      <ToolbarActionButton
        tooltip="Mini Game · Snake"
        ariaLabel="Buka mini game Snake"
        tone="emerald"
        onClick={onOpenGame}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 8h8a4 4 0 014 4v3a2 2 0 01-3.2 1.6L14 14h-4l-2.8 2.6A2 2 0 014 15v-3a4 4 0 014-4zM8 11v4m-2-2h4m6-1h.01M18 14h.01" />
        </svg>
      </ToolbarActionButton>

      <ToolbarActionButton
        tooltip={apiTestState === 'checking' ? 'Menguji API…' : 'Uji Koneksi API'}
        ariaLabel="Uji koneksi API"
        ariaBusy={apiTestState === 'checking'}
        disabled={apiTestState === 'checking'}
        tone={apiTestState === 'online' ? 'emerald' : apiTestState === 'offline' ? 'rose' : 'default'}
        onClick={onRunApiTest}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.5 5.5a5 5 0 017 0m-10 3a9 9 0 0113 0m-16 3a13 13 0 0119 0M12 18h.01M12 14.5a3.5 3.5 0 00-2.47 1.03" />
        </svg>
      </ToolbarActionButton>

      {user && (user.auth_level === 2 || user.auth_level === 3 || user.auth_level === 4) && (
        <ToolbarActionButton
          tooltip="Ruang Admin"
          ariaLabel="Buka Ruang Admin"
          tone="amber"
          onClick={onOpenAdmin}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3l8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3zm-3 9l2 2 4-4" />
          </svg>
        </ToolbarActionButton>
      )}
    </div>
  );
}
