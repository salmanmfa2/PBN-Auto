import type { ReactNode } from 'react';
import type { Feature, FeatureIconName } from '../landingData';

export function FeatureIcon({ name, className }: { name: FeatureIconName; className?: string }) {
  const paths: Record<FeatureIconName, ReactNode> = {
    analytics: (
      <>
        <path d="M4 19.5h16M6.5 16V10m5.5 6V5m5.5 11v-4" />
        <path d="M5 8.5l5-4 5 4 4-3" />
      </>
    ),
    insight: (
      <>
        <path d="M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3z" />
        <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15zM5 2l.7 2.3L8 5l-2.3.7L5 8l-.7-2.3L2 5l2.3-.7L5 2z" />
      </>
    ),
    dashboard: (
      <>
        <rect x="3" y="3" width="8" height="8" rx="1.5" />
        <rect x="13" y="3" width="8" height="5" rx="1.5" />
        <rect x="13" y="10" width="8" height="11" rx="1.5" />
        <rect x="3" y="13" width="8" height="8" rx="1.5" />
      </>
    ),
    people: (
      <>
        <path d="M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </>
    ),
    candidates: (
      <>
        <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M16 11l2 2 4-4" />
      </>
    ),
    document: (
      <>
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    performance: (
      <>
        <path d="M4 19.5h16M6.5 16v-3m5.5 3V6m5.5 10V9" />
        <path d="M5 9l5-4 5 2 4-4" />
      </>
    ),
    folder: <path d="M3 6a2 2 0 012-2h5l2 2h7a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V6zM3 9h18" />,
    transfer: (
      <>
        <path d="M7 7h13l-3-3M17 17H4l3 3" />
        <path d="M20 7l-3 3M4 17l3-3" />
      </>
    ),
    fragment: (
      <>
        <path d="M6 2h9l4 4v16H6zM15 2v5h5" />
        <path d="M9 11h7M9 15h7M9 19h4" />
        <path d="M3 7v10" />
      </>
    ),
    admin: (
      <>
        <path d="M12 3l8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  };

  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function StatusBadge({ feature }: { feature: Feature }) {
  if (feature.status === 'beta') {
    return (
      <span className="landing-status-badge landing-status-badge-beta badge shrink-0 gap-1.5 border border-brand-500/35 bg-brand-500/15 text-sky-300">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
        Beta
      </span>
    );
  }
  if (feature.status === 'experimental') {
    return (
      <span className="landing-status-badge landing-status-badge-exp badge shrink-0 gap-1.5 border border-amber-500/35 bg-amber-500/15 text-amber-300">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
        Experimental
      </span>
    );
  }
  if (feature.status === 'dev') {
    return (
      <span className="landing-status-badge landing-status-badge-dev badge shrink-0 border border-slate-700 bg-slate-800/80 text-slate-400">
        v2.0 Roadmap
      </span>
    );
  }
  if (feature.status === 'ready') {
    return (
      <span className="landing-status-badge landing-status-badge-ready badge shrink-0 gap-1.5 border border-emerald-500/35 bg-emerald-500/15 text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        Operational
      </span>
    );
  }
  return null;
}

export function QuickAccessChip({
  feature,
  tag,
  compact = false,
  onOpen,
}: {
  feature: Feature;
  tag: 'Recent' | 'Pinned';
  compact?: boolean;
  onOpen: (feature: Feature) => void;
}) {
  if (compact) {
    const isPinned = tag === 'Pinned';
    return (
      <button
        type="button"
        onClick={() => onOpen(feature)}
        className="landing-quick-chip group inline-flex min-w-0 max-w-full items-center gap-2 rounded-lg border border-surface-700/80 bg-surface-800/30 py-1.5 pl-1.5 pr-3 text-left transition-colors hover:border-brand-500/50 hover:bg-surface-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        <span className="landing-feature-icon flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface-800 text-slate-300 transition-colors group-hover:text-sky-300">
          <FeatureIcon name={feature.icon} className="h-3.5 w-3.5" />
        </span>
        <span className="truncate text-sm text-slate-100">{feature.title}</span>
        <span className={`text-xs ${isPinned ? 'text-amber-300' : 'text-slate-400'}`} aria-hidden="true">
          {isPinned ? '★' : '↺'}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(feature)}
      className="landing-quick-chip group flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-700/70 bg-slate-900/75 px-3 py-2.5 text-left shadow-sm ring-1 ring-inset ring-white/5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-400/55 hover:bg-slate-800/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 motion-reduce:transition-none"
    >
      <span className="landing-feature-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-400/25 bg-brand-500/15 text-sky-300 transition-transform group-hover:scale-105">
        <FeatureIcon name={feature.icon} className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-100">{feature.title}</span>
        <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <span className={`h-1 w-1 rounded-full ${tag === 'Pinned' ? 'bg-amber-400' : 'bg-sky-400'}`} />
          {tag}
        </span>
      </span>
      <span className="text-xs text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-400" aria-hidden="true">
        ↗
      </span>
    </button>
  );
}
