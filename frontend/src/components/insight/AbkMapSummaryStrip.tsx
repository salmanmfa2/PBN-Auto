import {
  ZONA_LABELS,
  type StatusFilter,
  type StatusKey,
  type ThresholdScheme,
  type ZonaFilter,
  type ZonaKey,
} from './abkMapHelpers';

interface AbkMapSummaryStripProps {
  scheme: ThresholdScheme;
  activeRegionLabel: string;
  overallMetrics: { bez: number; std: number; pct: number | null };
  statusFilter: StatusFilter;
  statusCounts: Record<StatusKey, number>;
  schemeLabels: Record<StatusKey, string>;
  onSelectStatus: (next: StatusFilter) => void;
  zonaFilter: ZonaFilter;
  zonaCounts: Record<ZonaKey, number>;
  onToggleZona: (key: ZonaKey) => void;
}

const ZONA_CARD_META: Array<{
  key: ZonaKey;
  subtitle: string;
  idleClass: string;
  activeClass: string;
  labelClass: string;
  valueClass: string;
  subClass: string;
}> = [
  {
    key: 'Perintis',
    subtitle: 'Klasifikasi Zona Merah',
    idleClass: 'border-red-500/30 bg-red-500/10 hover:border-red-400/60',
    activeClass: 'border-red-400 bg-red-500/20 ring-1 ring-red-400/50',
    labelClass: 'text-red-300',
    valueClass: 'text-red-200',
    subClass: 'text-red-300/80',
  },
  {
    key: 'Berkembang',
    subtitle: 'Klasifikasi Zona Kuning',
    idleClass: 'border-yellow-500/30 bg-yellow-500/10 hover:border-yellow-400/60',
    activeClass: 'border-yellow-400 bg-yellow-500/20 ring-1 ring-yellow-400/50',
    labelClass: 'text-yellow-300',
    valueClass: 'text-yellow-200',
    subClass: 'text-yellow-300/80',
  },
  {
    key: 'Mapan',
    subtitle: 'Klasifikasi Zona Hijau',
    idleClass: 'border-emerald-500/30 bg-emerald-500/10 hover:border-emerald-400/60',
    activeClass: 'border-emerald-400 bg-emerald-500/20 ring-1 ring-emerald-400/50',
    labelClass: 'text-emerald-300',
    valueClass: 'text-emerald-200',
    subClass: 'text-emerald-300/80',
  },
  {
    key: 'Strategis',
    subtitle: 'Klasifikasi Zona Biru',
    idleClass: 'border-blue-500/30 bg-blue-500/10 hover:border-blue-400/60',
    activeClass: 'border-blue-400 bg-blue-500/20 ring-1 ring-blue-400/50',
    labelClass: 'text-blue-300',
    valueClass: 'text-blue-200',
    subClass: 'text-blue-300/80',
  },
  {
    key: 'unset',
    subtitle: 'Kelola zona pada tab ini',
    idleClass: 'border-slate-800 bg-slate-950/50 hover:border-slate-700',
    activeClass: 'border-slate-500 bg-slate-800/80 ring-1 ring-slate-400/50',
    labelClass: 'text-slate-400',
    valueClass: 'text-slate-300',
    subClass: 'text-slate-400',
  },
];

export function AbkMapSummaryStrip({
  scheme,
  activeRegionLabel,
  overallMetrics,
  statusFilter,
  statusCounts,
  schemeLabels,
  onSelectStatus,
  zonaFilter,
  zonaCounts,
  onToggleZona,
}: AbkMapSummaryStripProps) {
  if (scheme === 'zona') {
    return (
      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        {ZONA_CARD_META.map((card, index) => {
          const isPressed = zonaFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              aria-pressed={isPressed}
              onClick={() => onToggleZona(card.key)}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                index === ZONA_CARD_META.length - 1 ? 'col-span-2 lg:col-span-1' : ''
              } ${
                isPressed ? card.activeClass : card.idleClass
              }`}
            >
              <p className={`text-[10px] font-semibold uppercase tracking-wider ${card.labelClass}`}>
                {ZONA_LABELS[card.key]}
              </p>
              <p className={`mt-1 font-mono text-lg font-bold ${card.valueClass}`}>
                {zonaCounts[card.key]}
              </p>
              <p className={`text-[11px] ${card.subClass}`}>{card.subtitle}</p>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
      <button
        type="button"
        onClick={() => onSelectStatus('all')}
        className={`col-span-2 rounded-xl border px-3.5 py-2.5 text-left transition lg:col-span-1 ${
          statusFilter === 'all'
            ? 'border-sky-500/50 bg-sky-500/10'
            : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {activeRegionLabel}
        </p>
        <p className="mt-1 font-mono text-lg font-bold text-sky-300">
          {overallMetrics.pct !== null ? `${overallMetrics.pct}%` : '—'}
        </p>
        <p className="text-[11px] text-slate-400">
          {overallMetrics.bez.toLocaleString()} / {overallMetrics.std.toLocaleString()}
        </p>
      </button>

      <button
        type="button"
        aria-pressed={statusFilter === 'under'}
        onClick={() => onSelectStatus(statusFilter === 'under' ? 'all' : 'under')}
        className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
          statusFilter === 'under'
            ? 'border-rose-400 bg-rose-500/20 ring-1 ring-rose-400/50'
            : 'border-rose-500/30 bg-rose-500/10 hover:border-rose-400/60'
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
          {schemeLabels.under}
        </p>
        <p className="mt-1 font-mono text-lg font-bold text-rose-200">{statusCounts.under}</p>
        <p className="text-[11px] text-rose-300/80">Unit prioritas pemenuhan</p>
      </button>

      <button
        type="button"
        aria-pressed={statusFilter === 'ideal'}
        onClick={() => onSelectStatus(statusFilter === 'ideal' ? 'all' : 'ideal')}
        className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
          statusFilter === 'ideal'
            ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400/50'
            : 'border-amber-500/30 bg-amber-500/10 hover:border-amber-400/60'
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
          {schemeLabels.ideal}
        </p>
        <p className="mt-1 font-mono text-lg font-bold text-amber-200">{statusCounts.ideal}</p>
        <p className="text-[11px] text-amber-300/80">Sesuai standar ABK</p>
      </button>

      <button
        type="button"
        aria-pressed={statusFilter === 'over'}
        onClick={() => onSelectStatus(statusFilter === 'over' ? 'all' : 'over')}
        className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
          statusFilter === 'over'
            ? 'border-emerald-400 bg-emerald-500/20 ring-1 ring-emerald-400/50'
            : 'border-emerald-500/30 bg-emerald-500/10 hover:border-emerald-400/60'
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
          {schemeLabels.over}
        </p>
        <p className="mt-1 font-mono text-lg font-bold text-emerald-200">{statusCounts.over}</p>
        <p className="text-[11px] text-emerald-300/80">Potensi redistribusi</p>
      </button>

      <button
        type="button"
        aria-pressed={statusFilter === 'unset'}
        onClick={() => onSelectStatus(statusFilter === 'unset' ? 'all' : 'unset')}
        className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
          statusFilter === 'unset'
            ? 'border-slate-500 bg-slate-800/80 ring-1 ring-slate-400/50'
            : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {schemeLabels.unset}
        </p>
        <p className="mt-1 font-mono text-lg font-bold text-slate-300">{statusCounts.unset}</p>
        <p className="text-[11px] text-slate-400">Kelola standar pada tab ini</p>
      </button>
    </div>
  );
}
