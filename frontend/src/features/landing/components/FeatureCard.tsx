import { useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent } from 'react';
import type { Feature } from '../landingData';
import { FeatureIcon, StatusBadge } from './LandingPrimitives';

export interface FeatureCardProps {
  feature: Feature;
  notificationCount: number;
  isFavorite: boolean;
  isLocked: boolean;
  index: number;
  wide?: boolean;
  onOpen: (feature: Feature) => void;
  onToggleFavorite: (feature: Feature) => void;
}

export function FeatureCard({
  feature,
  notificationCount,
  isFavorite,
  isLocked,
  index,
  wide = false,
  onOpen,
  onToggleFavorite,
}: FeatureCardProps) {
  const [spotlight, setSpotlight] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      active: true,
    });
  };

  const handleCardKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen(feature);
    }
  };

  const isDev = feature.status === 'dev';
  const borderFrame = isDev
    ? 'landing-card-frame-dev from-slate-700/60 via-slate-800/40 to-slate-700/60'
    : feature.featured
      ? 'landing-card-frame-active from-brand-400/60 via-sky-400/25 to-slate-700/60'
      : 'landing-card-frame-active from-brand-500/35 via-slate-700/45 to-brand-900/35';

  const favButton = (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onToggleFavorite(feature);
      }}
      aria-label={isFavorite ? `Lepas sematan ${feature.title}` : `Sematkan ${feature.title}`}
      aria-pressed={isFavorite}
      title={isFavorite ? 'Lepas sematan' : 'Sematkan menu'}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 sm:h-8 sm:w-8 ${
        isFavorite
          ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
          : 'border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-800/80 hover:text-slate-200'
      }`}
    >
      <svg
        className="h-4 w-4"
        fill={isFavorite ? 'currentColor' : 'none'}
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3z" />
      </svg>
    </button>
  );

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(feature)}
      onKeyDown={handleCardKeyDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
      className={`group/card relative cursor-pointer animate-fade-in-up rounded-2xl bg-gradient-to-br p-px text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-sky-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:transform-none ${borderFrame} ${isDev ? 'opacity-85 hover:opacity-100' : ''} ${wide ? 'md:col-span-2 lg:col-span-3' : ''}`}
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
        style={{
          opacity: spotlight.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spotlight.x}px ${spotlight.y}px, rgba(56, 189, 248, 0.16), transparent 70%)`,
        }}
        aria-hidden="true"
      />

      <div
        className={`landing-card-surface relative flex h-full rounded-[15px] bg-slate-900/78 p-4 ring-1 ring-inset ring-white/5 backdrop-blur-xl transition-colors group-hover/card:bg-slate-900/88 ${
          wide
            ? 'min-h-[96px] flex-col justify-between gap-4 lg:flex-row lg:items-center lg:px-5'
            : 'min-h-[140px] flex-col justify-between'
        }`}
      >
        {feature.featured && !isDev && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/65 to-transparent"
          />
        )}

        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <span
              className={`landing-feature-icon mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover/card:scale-105 ${
                isDev
                  ? 'border-slate-700/80 bg-slate-800/80 text-slate-400'
                  : feature.featured
                    ? 'border-brand-400/35 bg-brand-500/15 text-sky-300 shadow-xs'
                    : 'border-brand-500/25 bg-brand-500/10 text-sky-300'
              }`}
            >
              <FeatureIcon name={feature.icon} className="h-5 w-5" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold leading-snug text-slate-100 transition-colors group-hover/card:text-sky-300">
                  {feature.title}
                </span>
                {isLocked && (
                  <span
                    title="Akses terbatas sesuai kebijakan peran"
                    className="inline-flex items-center gap-1 rounded border border-slate-700/80 bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-400"
                  >
                    Restricted
                  </span>
                )}
              </div>
              <p className={`mt-1.5 text-xs leading-relaxed text-slate-300/85 ${wide ? 'line-clamp-2 lg:line-clamp-1' : 'line-clamp-2'}`}>
                {feature.subtitle}
              </p>
            </div>
          </div>
          {!wide && favButton}
        </div>

        <div
          className={
            wide
              ? 'flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3 lg:shrink-0 lg:border-t-0 lg:pt-0'
              : 'mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3'
          }
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge feature={feature} />
            {feature.isNew && (
              <span className="landing-status-badge landing-status-badge-new badge shrink-0 border border-sky-400/40 bg-sky-500/15 text-sky-200">
                New
              </span>
            )}
            {feature.key === 'plt-plh' && notificationCount > 0 && (
              <span
                className="badge border border-amber-500/35 bg-amber-500/15 text-amber-300"
                aria-label={`${notificationCount} notifikasi`}
              >
                {notificationCount} perhatian
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {wide && favButton}
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-300/80 transition-colors group-hover/card:text-sky-300">
              <span>{isDev ? 'Detail' : 'Buka modul'}</span>
              <svg
                className="h-3.5 w-3.5 transition-transform group-hover/card:translate-x-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
