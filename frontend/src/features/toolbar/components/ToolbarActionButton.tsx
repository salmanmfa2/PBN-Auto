import type { ReactNode } from 'react';

interface ToolbarActionButtonProps {
  tooltip: string;
  ariaLabel: string;
  onClick: () => void;
  disabled?: boolean;
  ariaBusy?: boolean;
  ariaExpanded?: boolean;
  ariaControls?: string;
  tone?: 'default' | 'amber' | 'emerald' | 'rose';
  children: ReactNode;
}

const TONE_CLASSES: Record<NonNullable<ToolbarActionButtonProps['tone']>, string> = {
  default: 'text-slate-300 hover:bg-slate-700/80 hover:text-white focus:ring-brand-400',
  amber: 'text-amber-300 hover:bg-amber-500/15 hover:text-amber-200 focus:ring-amber-300',
  emerald: 'text-emerald-300 hover:bg-emerald-500/15 hover:text-emerald-200 focus:ring-emerald-400',
  rose: 'text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 focus:ring-rose-400',
};

export function ToolbarActionButton({
  tooltip,
  ariaLabel,
  onClick,
  disabled,
  ariaBusy,
  ariaExpanded,
  ariaControls,
  tone = 'default',
  children,
}: ToolbarActionButtonProps) {
  return (
    <div className="group/tip relative">
      <button
        type="button"
        title={tooltip}
        aria-label={ariaLabel}
        aria-busy={ariaBusy}
        aria-expanded={ariaExpanded}
        aria-controls={ariaControls}
        onClick={onClick}
        disabled={disabled}
        className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 disabled:cursor-wait disabled:opacity-50 ${TONE_CLASSES[tone]}`}
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-[60] mt-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-medium text-slate-100 opacity-0 shadow-lg transition-opacity duration-150 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100"
      >
        {tooltip}
      </span>
    </div>
  );
}
