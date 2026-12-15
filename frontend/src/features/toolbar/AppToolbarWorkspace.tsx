import { useViewport } from '../../hooks/useViewport';
import { MobileAccountDrawer } from '../../components/mobile/MobileAccountDrawer';
import { MobileTopBar } from '../../components/mobile/MobileTopBar';
import { ToolbarCapsule } from './components/ToolbarCapsule';
import { ToolbarDialogModal } from './components/ToolbarDialogModal';
import { useToolbarDrag } from './hooks/useToolbarDrag';
import { useToolbarSessionAndPrefs } from './hooks/useToolbarSessionAndPrefs';
import {
  formatSessionRemaining,
  getAuthorityLabel,
  getAvatarAccent,
  getInitials,
} from './utils/toolbarHelpers';

export interface AppToolbarWorkspaceProps {
  onOpenChat?: () => void;
  onOpenFeedback?: () => void;
}

export function AppToolbarWorkspace({
  onOpenChat,
  onOpenFeedback,
}: AppToolbarWorkspaceProps = {}) {
  const { isMobile } = useViewport();
  const drag = useToolbarDrag();
  const state = useToolbarSessionAndPrefs();

  return (
    <>
      {isMobile ? (
        <>
          <MobileTopBar
            mode={state.mode ?? 'guest'}
            user={state.user}
            sessionRemainingSeconds={state.sessionRemainingSeconds}
            sessionRefreshing={state.sessionRefreshing}
            initials={getInitials(state.user?.name)}
            avatarAccentClass={getAvatarAccent(state.user?.auth_level)}
            onRefreshSession={() => void state.refreshAuthenticatedSession()}
            onOpenChat={onOpenChat}
            onOpenDrawer={() => state.setMobileDrawerOpen(true)}
          />
          <MobileAccountDrawer
            isOpen={state.mobileDrawerOpen}
            onClose={() => state.setMobileDrawerOpen(false)}
            mode={state.mode ?? 'guest'}
            user={state.user}
            authorityLabel={state.user ? getAuthorityLabel(state.user.auth_level) : 'Guest access'}
            initials={getInitials(state.user?.name)}
            avatarAccentClass={getAvatarAccent(state.user?.auth_level)}
            currentTime={state.currentTime}
            sessionRemainingText={
              state.mode === 'user'
                ? state.sessionRemainingSeconds === null
                  ? '--:--:--'
                  : formatSessionRemaining(state.sessionRemainingSeconds)
                : null
            }
            sessionRefreshing={state.sessionRefreshing}
            isSessionLow={state.sessionRemainingSeconds !== null && state.sessionRemainingSeconds < 300}
            onRefreshSession={() => void state.refreshAuthenticatedSession()}
            theme={state.theme}
            themeSaving={state.themeSaving}
            themeError={state.themeError}
            onThemeChange={(nextTheme) => void state.handleThemeChange(nextTheme)}
            landingUiMode={state.landingUiMode}
            onToggleLandingUi={() => void state.toggleLandingUi()}
            onOpenChat={onOpenChat}
            onOpenFeedback={onOpenFeedback}
            onOpenApiTest={() => void state.runApiTest()}
            onOpenPatchNotes={() => {
              state.setSelectedPatchVersion('2.0');
              state.setActiveDialog('patch');
            }}
            onOpenUnfixedNotes={() => state.setActiveDialog('unfixed')}
            onOpenGame={() => state.setActiveDialog('game')}
            onOpenAdmin={() => state.navigate('/admin')}
            onAccountAction={() => void state.handleAccountAction()}
          />
        </>
      ) : (
        <ToolbarCapsule
          mode={state.mode ?? 'guest'}
          user={state.user}
          currentTime={state.currentTime}
          sessionRemainingSeconds={state.sessionRemainingSeconds}
          sessionRefreshing={state.sessionRefreshing}
          onRefreshSession={() => void state.refreshAuthenticatedSession()}
          toolbarRef={drag.toolbarRef}
          isDragging={drag.isDragging}
          toolbarPosition={drag.toolbarPosition}
          isToolbarTotallyHidden={state.isToolbarTotallyHidden}
          onToggleTotalHide={state.toggleTotalHide}
          onPositionKeyDown={drag.handlePositionKeyDown}
          onDragStart={drag.handleDragStart}
          onDragMove={drag.handleDragMove}
          onDragEnd={drag.handleDragEnd}
          theme={state.theme}
          themeMenuOpen={state.themeMenuOpen}
          themeSaving={state.themeSaving}
          themeError={state.themeError}
          themeMenuRef={state.themeMenuRef}
          onToggleThemeMenu={() => state.setThemeMenuOpen((open) => !open)}
          onSelectTheme={(nextTheme) => void state.handleThemeChange(nextTheme)}
          showExtraTools={state.showExtraTools}
          onToggleExtraTools={() => state.setShowExtraTools((visible) => !visible)}
          landingUiMode={state.landingUiMode}
          apiTestState={state.apiTestState}
          onToggleLandingUi={() => void state.toggleLandingUi()}
          onOpenPatchNotes={() => {
            state.setSelectedPatchVersion('1.7.3');
            state.setActiveDialog('patch');
          }}
          onOpenUnfixedNotes={() => state.setActiveDialog('unfixed')}
          onOpenGame={() => state.setActiveDialog('game')}
          onRunApiTest={() => void state.runApiTest()}
          onOpenAdmin={() => state.navigate('/admin')}
          onAccountAction={() => void state.handleAccountAction()}
        />
      )}

      <ToolbarDialogModal
        activeDialog={state.activeDialog}
        closeButtonRef={state.closeButtonRef}
        onClose={() => state.setActiveDialog(null)}
        apiTestState={state.apiTestState}
        apiDiagnostics={state.apiDiagnostics}
        apiElapsedMs={state.apiElapsedMs}
        onRunApiTest={() => void state.runApiTest()}
        selectedPatchVersion={state.selectedPatchVersion}
        onSelectPatchVersion={state.setSelectedPatchVersion}
      />
    </>
  );
}
