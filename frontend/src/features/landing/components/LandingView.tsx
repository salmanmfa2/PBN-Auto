import bgImage from '../../../assets/bg.jpg';
import { useViewport } from '../../../hooks/useViewport';
import type { LandingUiMode } from '../../../utils/landingUi';
import { APP_VERSION_LABEL, FEATURES, GROUPS } from '../landingData';
import { useLandingState } from '../useLandingState';
import { FeatureCard } from './FeatureCard';
import { FeatureRow } from './FeatureRow';
import { LandingHero } from './LandingHero';
import { LandingModals } from './LandingModals';
import { QuickAccessChip } from './LandingPrimitives';

export function LandingView({ mode = 'legacy' }: { mode?: LandingUiMode }) {
  const { isCoarsePointer } = useViewport();
  const state = useLandingState();
  const isAlternative = mode === 'alternative';
  let animationIndex = 0;

  return (
    <main
      onMouseMove={isAlternative || isCoarsePointer ? undefined : state.handlePointerMove}
      className={`landing-page relative isolate min-h-dvh overflow-x-hidden px-4 pb-12 pt-5 text-slate-100 sm:px-6 md:pt-24 lg:pt-28 ${
        isAlternative ? 'bg-surface-900' : 'bg-surface-950'
      }`}
    >
      {isAlternative ? (
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_40%_at_15%_-10%,rgba(14,165,233,0.12),transparent)]" aria-hidden="true" />
      ) : (
        <div aria-hidden="true" className="landing-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <img
            src={bgImage}
            alt=""
            className="landing-backdrop-img h-full w-full object-cover object-[center_35%] brightness-[0.38] contrast-[1.12] saturate-[0.80] transition-transform duration-500 ease-out will-change-transform"
            style={{ transform: state.prefersReducedMotion ? 'scale(1.04)' : `scale(1.06) translate3d(${state.pointerOffset.x}px, ${state.pointerOffset.y}px, 0)` }}
          />
          <div className="landing-backdrop-tint absolute inset-0 bg-surface-950/60 mix-blend-multiply" />
          <div className="landing-backdrop-scrim absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/60 to-surface-950/95" />
          <div
            className="landing-backdrop-vignette absolute inset-0"
            style={{
              background: state.prefersReducedMotion
                ? 'radial-gradient(ellipse 80% 55% at 50% 18%, rgba(14, 165, 233, 0.15), rgba(2, 6, 23, 0.9) 82%)'
                : `radial-gradient(640px circle at ${state.spotlightPos.x}% ${state.spotlightPos.y}%, rgba(56, 189, 248, 0.13), transparent 70%), radial-gradient(ellipse 80% 55% at 50% 18%, rgba(14, 165, 233, 0.12), rgba(2, 6, 23, 0.9) 84%)`,
            }}
          />
        </div>
      )}

      <div className={`mx-auto w-full ${isAlternative ? 'max-w-5xl' : 'max-w-6xl'}`}>
        <LandingHero
          mode={mode}
          greetingName={state.greetingName}
          roleInfo={state.roleInfo}
          operationalCount={state.operationalCount}
          notificationCount={state.notifications.length}
          visibleCount={state.visibleFeatures.length}
          searchInputRef={state.searchInputRef}
          searchQuery={state.searchQuery}
          onSearchChange={state.setSearchQuery}
          selectedGroup={state.selectedGroup}
          onSelectGroup={state.setSelectedGroup}
          onlyReady={state.onlyReady}
          onToggleOnlyReady={() => state.setOnlyReady((prev) => !prev)}
          onOpenPltFeature={state.openFeature}
        />

        {state.notifications.length > 0 && (
          <button
            type="button"
            onClick={() => state.openFeature(FEATURES.find((f) => f.key === 'plt-plh')!)}
            className="mb-6 flex w-full items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/45 px-4 py-3.5 text-left shadow-lg backdrop-blur-md transition hover:bg-amber-900/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/20 text-amber-300">
              !
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-100">Notifikasi Manajemen Plt./Plh.</span>
              <span className="mt-0.5 block text-xs text-slate-300">
                {state.notifications.length} penugasan memerlukan tindak lanjut — klik untuk membuka monitoring
              </span>
            </span>
            <span className="text-sm font-medium text-amber-300" aria-hidden="true">Lihat →</span>
          </button>
        )}

        {state.notificationError && (
          <div role="alert" className="mb-4 rounded-xl border border-brand-500/40 bg-slate-900/80 px-4 py-3 text-sm text-slate-200">
            Notifikasi Plt./Plh. tidak dapat dimuat: {state.notificationError}
          </div>
        )}
        {state.menuAccessError && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-700/50 bg-slate-900/80 px-4 py-3 text-sm text-rose-200">
            Izin menu tidak dapat dimuat: {state.menuAccessError}
            <button className="ml-3 underline" onClick={() => void state.reload()} type="button">
              Coba lagi
            </button>
          </div>
        )}
        {state.storageError && (
          <div role="alert" className="mb-4 rounded-xl border border-brand-500/40 bg-slate-900/80 px-4 py-3 text-sm text-slate-200">
            {state.storageError}
          </div>
        )}

        {!state.normalizedQuery && state.selectedGroup === 'ALL' && !state.onlyReady
          && (state.visibleFavorites.length > 0 || state.visibleRecent.length > 0) && (
          <section
            aria-label="Akses cepat"
            className={`landing-quick-section mb-8 ${
              isAlternative
                ? ''
                : 'rounded-2xl border border-slate-700/65 bg-slate-900/65 p-4 shadow-lg ring-1 ring-inset ring-white/5 backdrop-blur-xl sm:p-5'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Akses Cepat</h2>
              {!isAlternative && state.visibleRecent.length > 0 && (
                <button
                  type="button"
                  onClick={state.clearRecent}
                  className="text-xs font-medium text-slate-400 transition hover:text-slate-200"
                >
                  Bersihkan riwayat
                </button>
              )}
            </div>
            <div className={isAlternative ? 'flex flex-wrap gap-2' : 'grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3'}>
              {state.visibleFavorites.map((feature) => (
                <QuickAccessChip key={`fav-${feature.key}`} feature={feature} tag="Pinned" compact={isAlternative} onOpen={state.openFeature} />
              ))}
              {state.visibleRecent
                .filter((recent) => !state.favoriteKeys.includes(recent.key))
                .map((feature) => (
                  <QuickAccessChip key={`rec-${feature.key}`} feature={feature} tag="Recent" compact={isAlternative} onOpen={state.openFeature} />
                ))}
            </div>
          </section>
        )}

        {state.visibleFeatures.length === 0 ? (
          <div className="rounded-2xl border border-slate-700/70 bg-slate-900/75 px-5 py-12 text-center backdrop-blur-xl">
            <p className="text-sm font-medium text-slate-200">
              Tidak ada menu yang cocok dengan filter saat ini{state.searchQuery ? ` ("${state.searchQuery}")` : ''}.
            </p>
            <button
              type="button"
              onClick={() => {
                state.setSearchQuery('');
                state.setSelectedGroup('ALL');
                state.setOnlyReady(false);
              }}
              className="btn-secondary mt-4 text-xs"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {GROUPS.map((group) => {
              const groupFeatures = state.visibleFeatures.filter((feature) => feature.group === group);
              if (groupFeatures.length === 0) return null;
              const headingId = `group-${group.replace(/\W+/g, '-').toLowerCase()}`;

              return (
                <section key={group} aria-labelledby={headingId}>
                  <div className="mb-3 flex items-center gap-3">
                    <h2 id={headingId} className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">
                      {group}
                    </h2>
                    <div className="h-px flex-1 bg-slate-800/80" />
                    <span className="text-xs text-slate-400">{groupFeatures.length} modul</span>
                  </div>

                  {isAlternative ? (
                    <ul className="landing-card-surface divide-y divide-surface-800 overflow-hidden rounded-xl border border-surface-700/70 bg-surface-800/30">
                      {groupFeatures.map((feature) => (
                        <FeatureRow
                          key={feature.key}
                          feature={feature}
                          notificationCount={state.notifications.length}
                          isFavorite={state.favoriteKeys.includes(feature.key)}
                          isLocked={!state.isLoadingMenuAccess && !state.menuAccessError && !state.canView(feature.key)}
                          onOpen={state.openFeature}
                          onToggleFavorite={state.toggleFavorite}
                        />
                      ))}
                    </ul>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {groupFeatures.map((feature) => {
                        const idx = animationIndex;
                        animationIndex += 1;
                        return (
                          <FeatureCard
                            key={feature.key}
                            feature={feature}
                            notificationCount={state.notifications.length}
                            isFavorite={state.favoriteKeys.includes(feature.key)}
                            isLocked={!state.isLoadingMenuAccess && !state.menuAccessError && !state.canView(feature.key)}
                            index={idx}
                            wide={groupFeatures.length === 1}
                            onOpen={state.openFeature}
                            onToggleFavorite={state.toggleFavorite}
                          />
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {isAlternative && <p className="mt-12 text-xs text-slate-400">{APP_VERSION_LABEL}</p>}
      </div>

      <LandingModals
        passcodeFeature={state.passcodeFeature}
        passcodeInput={state.passcodeInput}
        passcodeError={state.passcodeError}
        onPasscodeInputChange={(val) => {
          state.setPasscodeInput(val);
          state.setPasscodeError(null);
        }}
        onClosePasscode={() => {
          state.setPasscodeFeature(null);
          state.setPasscodeInput('');
          state.setPasscodeError(null);
        }}
        onSubmitPasscode={() => {
          if (state.passcodeInput !== '1234') {
            state.setPasscodeError('Passcode tidak sesuai.');
            return;
          }
          const target = state.passcodeFeature;
          state.setPasscodeFeature(null);
          state.setPasscodeInput('');
          state.setPasscodeError(null);
          if (target) state.openVerifiedFeature(target);
        }}
        developmentMenu={state.developmentMenu}
        onCloseDevelopment={() => state.setDevelopmentMenu(null)}
      />
    </main>
  );
}
