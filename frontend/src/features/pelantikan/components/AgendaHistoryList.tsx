import type { PelantikanAgendaSummary } from '../../../types';
import { AgendaHistoryCard } from './AgendaHistoryCard';

interface AgendaHistoryListProps {
  agendas: PelantikanAgendaSummary[];
  canEditAgenda: boolean;
  deletingHistoryAgendaId: string | null;
  onCreateFirst: () => void;
  onOpenAgenda: (id: string) => void;
  onDeleteAgenda: (item: PelantikanAgendaSummary) => void;
}

export function AgendaHistoryList({
  agendas,
  canEditAgenda,
  deletingHistoryAgendaId,
  onCreateFirst,
  onOpenAgenda,
  onDeleteAgenda,
}: AgendaHistoryListProps) {
  return (
    <section className="pel-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold">Riwayat Agenda</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Daftar agenda pelantikan yang dibuat oleh akun Anda.
          </p>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 font-mono text-xs font-semibold text-slate-200">
          {agendas.length} agenda
        </span>
      </div>

      {agendas.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-700 p-8 text-center">
          <p className="text-sm text-slate-400">Belum ada agenda pelantikan yang dibuat.</p>
          {canEditAgenda && (
            <button
              type="button"
              onClick={onCreateFirst}
              className="btn-primary mt-4"
            >
              Buat agenda pertama
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {agendas.map((item) => (
            <AgendaHistoryCard
              key={item.id}
              item={item}
              canEditAgenda={canEditAgenda}
              isDeletingAny={deletingHistoryAgendaId !== null}
              onOpen={onOpenAgenda}
              onDelete={onDeleteAgenda}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
