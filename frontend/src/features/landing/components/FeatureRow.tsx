import type { Feature } from '../landingData';
import { FeatureIcon, StatusBadge } from './LandingPrimitives';

export interface FeatureRowProps {
  feature: Feature;
  notificationCount: number;
  isFavorite: boolean;
  isLocked: boolean;
  onOpen: (feature: Feature) => void;
  onToggleFavorite: (feature: Feature) => void;
}

export function FeatureRow({
  feature,
  notificationCount,
  isFavorite,
  isLocked,
  onOpen,
  onToggleFavorite,
}: FeatureRowProps) {
  const isDev = feature.status === 'dev';
  const iconTone = isDev
    ? 'border-surface-700/70 bg-surface-800/50 text-slate-500'
    : feature.featured
      ? 'border-brand-500/50 bg-brand-500/20 text-sky-200'
      : 'border-surface-700 bg-surface-800 text-slate-300';

  return (
    <li className="group/row relative">
      <button
        type="button"
        onClick={() => onOpen(feature)}
        className="flex w-full items-center gap-4 py-3.5 pl-4 pr-16 text-left transition-colors hover:bg-surface-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400 motion-reduce:transition-none"
      >
        <span className={`landing-feature-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${iconTone}`}>
          <FeatureIcon name={feature.icon} className="h-5 w-5" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`text-sm font-semibold leading-snug ${isDev ? 'text-slate-300' : 'text-slate-100'}`}>
              {feature.title}
            </span>
            <StatusBadge feature={feature} />
            {feature.isNew && (
              <span className="landing-status-badge landing-status-badge-new badge shrink-0 border border-sky-400/40 bg-sky-500/15 text-sky-200">
                New
              </span>
            )}
            {feature.key === 'plt-plh' && notificationCount > 0 && (
              <span
                className="badge border border-amber-500/30 bg-amber-500/15 text-amber-300"
                aria-label={`${notificationCount} notifikasi`}
              >
                {notificationCount} perhatian
              </span>
            )}
          </span>
          <span className="mt-0.5 line-clamp-2 block max-w-2xl text-xs leading-relaxed text-slate-400">
            {feature.subtitle}
          </span>
        </span>

        {isLocked ? (
          <span title="Akses terbatas sesuai kebijakan peran" className="shrink-0 text-slate-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 018 0v3" />
            </svg>
            <span className="sr-only">Akses terbatas</span>
          </span>
        ) : (
          <svg
            className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover/row:translate-x-0.5 group-hover/row:text-sky-300 motion-reduce:transition-none"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        )}
      </button>

      <button
        type="button"
        onClick={() => onToggleFavorite(feature)}
        aria-label={isFavorite ? `Lepas sematan ${feature.title}` : `Sematkan ${feature.title}`}
        aria-pressed={isFavorite}
        title={isFavorite ? 'Lepas sematan' : 'Sematkan menu'}
        className={`absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 sm:h-8 sm:w-8 ${
          isFavorite
            ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            : 'border-transparent text-slate-400 hover:border-surface-700 hover:bg-surface-800 hover:text-slate-200'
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
    </li>
  );
}
