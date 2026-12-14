import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ToolbarTone = 'neutral' | 'primary' | 'pressed' | 'warning';

type ToolbarButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  tone?: ToolbarTone;
  iconOnly?: boolean;
  icon?: ReactNode;
};

const BASE_CLASS =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-40';
const TONE_CLASS: Record<ToolbarTone, string> = {
  neutral: 'border-slate-700 bg-slate-950/60 text-slate-200 hover:bg-slate-800',
  primary: 'border-sky-500 bg-sky-500 text-white shadow-sm hover:bg-sky-400',
  pressed: 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20',
};

export function ToolbarIcon({
  className = 'size-4 shrink-0',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export function ToolbarButton({
  tone = 'neutral',
  iconOnly = false,
  icon,
  children,
  ...props
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`${BASE_CLASS} ${iconOnly ? 'size-9' : 'px-3'} ${TONE_CLASS[tone]}`}
    >
      {icon && <ToolbarIcon>{icon}</ToolbarIcon>}
      {children}
    </button>
  );
}
