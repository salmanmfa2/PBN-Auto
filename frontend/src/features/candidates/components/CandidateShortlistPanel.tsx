import type {
  CandidatePreparationCandidate,
  CandidatePreparationWorkspace,
} from '../../../types';
import { displayDate, isEligible } from '../utils/candidateHelpers';
import { PriorityBadge } from './PriorityBadge';

interface CandidateShortlistPanelProps {
  activeWorkspace: CandidatePreparationWorkspace | null;
  candidates: CandidatePreparationCandidate[];
  canEditWorkspaces: boolean;
  isLoadingCandidates: boolean;
  isSavingCandidate: boolean;
  isExporting: boolean;
  onCreateWorkspace: () => void;
  onEditWorkspace: (workspace: CandidatePreparationWorkspace) => void;
  onOpenFinder: () => void;
  onExportWorkspace: () => void;
  onEditCandidate: (candidate: CandidatePreparationCandidate) => void;
  onRemoveCandidate: (candidate: CandidatePreparationCandidate) => void;
}

export function CandidateShortlistPanel({
  activeWorkspace,
  candidates,
  canEditWorkspaces,
  isLoadingCandidates,
  isSavingCandidate,
  isExporting,
  onCreateWorkspace,
  onEditWorkspace,
  onOpenFinder,
  onExportWorkspace,
  onEditCandidate,
  onRemoveCandidate,
}: CandidateShortlistPanelProps) {
  if (!activeWorkspace) {
    return (
      <section className="min-w-0 space-y-5">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-surface-700 bg-surface-900/50 px-6 py-16 text-center">
          <h2 className="text-base font-semibold text-slate-200">Belum ada workspace dipilih</h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
            Pilih workspace di panel kiri atau buat workspace baru untuk mulai menyusun daftar kandidat.
          </p>
          {canEditWorkspaces && (
            <button
              type="button"
              onClick={onCreateWorkspace}
              className="btn-primary mt-5 inline-flex items-center gap-2"
            >
              + Workspace Baru
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="min-w-0 space-y-5">
      <section className="rounded-2xl border border-surface-700/80 bg-surface-900 p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate text-xl font-bold text-slate-50">
                {activeWorkspace.workspace_name}
              </h2>
              <PriorityBadge priority={activeWorkspace.priority} />
              <span className="rounded-full border border-brand-500/30 bg-brand-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                {activeWorkspace.output_style} ·{' '}
                {activeWorkspace.output_style === 'Batch'
                  ? '2 kandidat / slide'
                  : '1 kandidat / slide'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-300">
              <span className="text-slate-500">Target Jabatan:</span>{' '}
              {activeWorkspace.target_jabatan}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tanggal dokumen: {displayDate(activeWorkspace.date)} · {candidates.length} kandidat terpilih
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canEditWorkspaces && (
              <>
                <button
                  type="button"
                  onClick={() => onEditWorkspace(activeWorkspace)}
                  className="rounded-xl border border-surface-700 bg-surface-950 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-surface-800 hover:text-slate-100"
                >
                  Edit Info
                </button>
                <button
                  type="button"
                  onClick={onOpenFinder}
                  className="inline-flex items-center gap-2 rounded-xl border border-brand-500/40 bg-brand-500/15 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-brand-500/25"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
                  </svg>
                  Tambah Kandidat
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onExportWorkspace}
              disabled={isExporting || candidates.length === 0}
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
              </svg>
              {isExporting ? 'Membuat PPTX…' : 'Ekspor PPTX'}
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-surface-700/80 bg-surface-900 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-800 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-semibold text-slate-100">Kandidat Terpilih</h3>
              <span className="rounded-full border border-surface-700 bg-surface-800 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
                {candidates.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Urutan kandidat dipertahankan pada slide PPTX saat diekspor.
            </p>
          </div>

          {isLoadingCandidates && (
            <span role="status" className="text-xs text-slate-400">
              Memuat kandidat…
            </span>
          )}
        </div>

        {!isLoadingCandidates && candidates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-surface-700 bg-surface-950/60 px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-200">
              Belum ada kandidat di workspace ini
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Buka Talent Finder untuk mencari dan menambahkan pegawai yang memenuhi syarat.
            </p>
            {canEditWorkspaces && (
              <button
                type="button"
                onClick={onOpenFinder}
                className="btn-primary mt-4 inline-flex items-center gap-2 text-sm"
              >
                + Pilih Kandidat dari Talent Finder
              </button>
            )}
          </div>
        ) : (
          <ol className="space-y-3">
            {candidates.map((candidate, index) => {
              const eligible = isEligible(candidate);
              const hasConsideration = candidate.consideration.trim().length > 0;

              return (
                <li
                  key={candidate.employee_id}
                  className="rounded-xl border border-surface-700/80 bg-surface-950/90 p-4 transition hover:border-surface-600"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand-500/30 bg-brand-500/10 text-xs font-bold text-sky-300">
                        #{index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-slate-100">
                            {candidate.nama || `Pegawai ${candidate.employee_id}`}
                          </h4>
                          <span className="rounded border border-surface-700 bg-surface-900 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                            {candidate.nip || 'NIP tidak tersedia'}
                          </span>
                          {!eligible && (
                            <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-medium text-rose-300">
                              Eselon tidak memenuhi syarat
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-slate-300">
                          {candidate.jabatan || 'Jabatan tidak tersedia'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {candidate.eselon || 'Eselon tidak tersedia'}
                          {candidate.unit_eselon_ii ? ` · ${candidate.unit_eselon_ii}` : ''}
                        </p>
                      </div>
                    </div>

                    {canEditWorkspaces && (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={isSavingCandidate}
                          onClick={() => onEditCandidate(candidate)}
                          className="rounded-lg border border-surface-700 bg-surface-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-brand-500/40 hover:bg-surface-800 hover:text-sky-200 disabled:opacity-50"
                        >
                          {hasConsideration ? 'Edit Data & Pertimbangan' : 'Atur Data & Pertimbangan'}
                        </button>
                        <button
                          type="button"
                          disabled={isSavingCandidate}
                          onClick={() => onRemoveCandidate(candidate)}
                          className="rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-rose-400 transition hover:border-rose-500/30 hover:bg-rose-950/30 hover:text-rose-300 disabled:opacity-50"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 rounded-lg border border-surface-800 bg-surface-900/70 px-3.5 py-2.5">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Catatan Pertimbangan
                    </span>
                    {hasConsideration ? (
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-200">
                        {candidate.consideration}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs italic text-slate-500">
                        Belum ada catatan pertimbangan untuk kandidat ini.
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </section>
  );
}
