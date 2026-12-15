import type { CandidatePreparationPriority } from '../../../types';

const PRIORITY_STYLES: Record<CandidatePreparationPriority, string> = {
  high: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
  med: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  low: 'border-surface-600 bg-surface-800 text-slate-300',
};

const PRIORITY_LABELS: Record<CandidatePreparationPriority, string> = {
  high: 'High',
  med: 'Medium',
  low: 'Low',
};

export function PriorityBadge({ priority }: { priority: CandidatePreparationPriority }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${PRIORITY_STYLES[priority]}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
