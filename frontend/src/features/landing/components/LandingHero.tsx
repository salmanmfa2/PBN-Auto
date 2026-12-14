import type { RefObject } from 'react';
import type { LandingUiMode } from '../../../utils/landingUi';
import {
  APP_VERSION_LABEL,
  FEATURES,
  getWibDateLabel,
  getWibGreeting,
  GROUPS,
  type Feature,
  type FeatureGroup,
} from '../landingData';

interface LandingHeroProps {
  mode: LandingUiMode;
  greetingName: string;
  roleInfo: { label: string; tier: string };
  operationalCount: number;
  notificationCount: number;
  visibleCount: number;
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedGroup: 'ALL' | FeatureGroup;
  onSelectGroup: (group: 'ALL' | FeatureGroup) => void;
  onlyReady: boolean;
  onToggleOnlyReady: () => void;
  onOpenPltFeature: (feature: Feature) => void;
}

export function LandingHero({
  mode,
  greetingName,
  roleInfo,
  operationalCount,
  notificationCount,
  visibleCount,
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedGroup,
  onSelectGroup,
  onlyReady,
  onToggleOnlyReady,
  onOpenPltFeature,
}: LandingHeroProps) {
  if (mode === 'alternative') {
    const isFiltered = Boolean(searchQuery.trim()) || selectedGroup !== 'ALL';
    return (
      <header className="landing-hero mb-8">
        <h1 className="break-words text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
          {getWibGreeting()}, {greetingName}
        </h1>
        <p className="mt-2 text-base text-slate-400">{getWibDateLabel()}</p>

        <div className="mt-6">
          <div className="relative">
            <label htmlFor="landing-search" className="sr-only">
              Cari menu berdasarkan nama atau deskripsi
            </label>
            <svg
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M20 20l-4-4" />
            </svg>
            <input
              id="landing-search"
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Cari modul, analisis, atau dokumen"
              className="input h-12 pl-12 pr-14 text-base focus-visible:ring-2 focus-visible:ring-brand-400"
            />
            {!searchQuery && (
              <kbd className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded border border-surface-700 bg-surface-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
                /
              </kbd>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Filter kategori menu" className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
              {(['ALL', ...GROUPS] as const).map((tab) => {
                const active = selectedGroup === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectGroup(tab)}
                    className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                      active
                        ? 'bg-brand-500/15 text-sky-200 ring-1 ring-inset ring-brand-500/40'
                        : 'text-slate-400 hover:bg-surface-800 hover:text-slate-200'
                    }`}
                  >
                    {tab === 'ALL' ? 'Semua modul' : tab}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400" aria-live="polite">
              {isFiltered
                ? `${visibleCount} modul ditemukan`
                : `${operationalCount} dari ${FEATURES.length} modul aktif`}
            </p>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="landing-hero mb-8 rounded-3xl border border-slate-700/65 bg-slate-900/72 p-6 shadow-[0_24px_70px_-16px_rgba(2,6,23,0.85)] ring-1 ring-inset ring-white/10 backdrop-blur-xl sm:p-8">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <div className="mb-3 inline-flex flex-wrap items-center gap-2 rounded-full border border-brand-400/35 bg-brand-500/15 px-3 py-1 text-xs font-medium text-sky-200 backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>{APP_VERSION_LABEL}</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-200">{getWibDateLabel()}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-4xl">
            {getWibGreeting()}, <span className="text-sky-400">{greetingName}</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300/85">
            Hubungi Salman untuk special user registration
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:shrink-0">
          <div className="landing-telemetry-pill rounded-xl border border-slate-700/70 bg-slate-950/55 px-4 py-2.5 backdrop-blur-xs">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Modul Aktif</p>
            <p className="mt-0.5 text-lg font-bold text-slate-100">
              {operationalCount} <span className="text-xs font-normal text-slate-400">/ {FEATURES.length}</span>
            </p>
          </div>

          <div className="landing-telemetry-pill rounded-xl border border-slate-700/70 bg-slate-950/55 px-4 py-2.5 backdrop-blur-xs">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Hak Akses</p>
            <p className="mt-0.5 truncate text-sm font-bold text-sky-300">{roleInfo.label}</p>
            <p className="text-[11px] text-slate-400">{roleInfo.tier}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              const pltFeature = FEATURES.find((feature) => feature.key === 'plt-plh');
              if (pltFeature) onOpenPltFeature(pltFeature);
            }}
            className="landing-telemetry-pill col-span-2 rounded-xl border border-slate-700/70 bg-slate-950/55 px-4 py-2.5 text-left backdrop-blur-xs transition hover:border-brand-400/50 hover:bg-slate-900/75 sm:col-span-1"
          >
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Notifikasi Plt.</p>
            <p className={`mt-0.5 text-lg font-bold ${notificationCount > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
              {notificationCount} <span className="text-xs font-normal text-slate-400">record</span>
            </p>
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-slate-800/90 pt-5 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Cari menu berdasarkan nama atau deskripsi</span>
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M20 20l-4-4" />
          </svg>
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari modul, analisis, atau dokumen..."
            className="input h-10 bg-slate-950/65 pl-10 pr-12 focus-visible:ring-2 focus-visible:ring-brand-400"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-700 bg-slate-800/90 px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
            /
          </kbd>
        </label>

        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0" role="tablist" aria-label="Filter kategori menu">
          {(['ALL', ...GROUPS] as const).map((tab) => {
            const active = selectedGroup === tab;
            const count = tab === 'ALL' ? FEATURES.length : FEATURES.filter((f) => f.group === tab).length;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectGroup(tab)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'border border-slate-700/80 bg-slate-950/55 text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                <span>{tab === 'ALL' ? 'Semua' : tab}</span>
                <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={onlyReady}
            onClick={onToggleOnlyReady}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              onlyReady
                ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-700/80 bg-slate-950/55 text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
            }`}
            title="Sembunyikan modul v2.0 Roadmap"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${onlyReady ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            Siap Pakai
          </button>
        </div>
      </div>
    </header>
  );
}
