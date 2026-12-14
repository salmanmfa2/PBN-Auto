import type { ChoiceState, DocumentPreviewGroup } from '../types';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  previewGroups: DocumentPreviewGroup[];
  choices: ChoiceState;
  excludedDocumentKeys: Set<string>;
  selectedGroupCount: number;
  selectedPersonCount: number;
  canEditAgenda: boolean;
  choicesDirty: boolean;
  isSaving: boolean;
  isGenerating: boolean;
  isGeneratingAppendix: boolean;
  error: string | null;
  notice: string | null;
  onClose: () => void;
  onToggleDocumentDownload: (key: string) => void;
  onSaveChoices: () => void;
  onGenerateAppendix: () => void;
  onGenerateDocuments: () => void;
}

export function DocumentPreviewModal({
  isOpen,
  previewGroups,
  choices,
  excludedDocumentKeys,
  selectedGroupCount,
  selectedPersonCount,
  canEditAgenda,
  choicesDirty,
  isSaving,
  isGenerating,
  isGeneratingAppendix,
  error,
  notice,
  onClose,
  onToggleDocumentDownload,
  onSaveChoices,
  onGenerateAppendix,
  onGenerateDocuments,
}: DocumentPreviewModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-preview-title"
        className="pel-modal my-auto flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl sm:p-6"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 id="document-preview-title" className="text-lg font-bold">Pratinjau Dokumen ND</h2>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Pilih dokumen per Unit Eselon II dan moda. Satu dokumen diunduh sebagai DOCX; beberapa dokumen digabung dalam ZIP.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau"
            title="Tutup pratinjau"
            className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        {choicesDirty && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            Pilihan belum disimpan. Simpan pilihan sebelum membuat dokumen.
          </div>
        )}
        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}
        {!choicesDirty && notice && (
          <div role="status" className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            {notice}
          </div>
        )}

        <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {previewGroups.length === 0 ? (
            <p className="pel-subpanel rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
              Belum ada pegawai cocok yang dipilih untuk dokumen.
            </p>
          ) : (
            previewGroups.map((group) => (
              <div key={group.key} className="pel-subpanel overflow-hidden rounded-xl border border-slate-700 bg-slate-950/60">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 bg-slate-950/70 p-4 text-left transition hover:bg-slate-900">
                    <span className="min-w-0">
                      <span className="block font-bold text-brand-300">{group.unit}</span>
                      {group.sourceSheet && (
                        <span className="mt-1 block text-xs text-slate-400">
                          Sheet: {group.sourceSheet}
                        </span>
                      )}
                      <span className="mt-1.5 flex flex-wrap gap-1.5">
                        {group.modalityCounts.daring > 0 && (
                          <span className="inline-flex rounded-full border border-brand-500/30 bg-brand-500/10 px-2.5 py-0.5 text-xs font-semibold text-brand-200">
                            Daring · {group.modalityCounts.daring} pegawai
                          </span>
                        )}
                        {group.modalityCounts.luring > 0 && (
                          <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                            Luring · {group.modalityCounts.luring} pegawai
                          </span>
                        )}
                      </span>
                    </span>
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0 text-slate-400">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </summary>
                  <ul className="divide-y divide-slate-800 border-t border-slate-800">
                    {group.people.map((person) => (
                      <li key={person.id} className="flex flex-wrap items-start justify-between gap-2 border-l-2 border-brand-500/40 bg-slate-900/40 px-4 py-3 text-sm">
                        <span className="min-w-0 font-medium text-slate-100">
                          {person.nama || person.source_nama_nip || `Baris ${person.row_number}`}
                          {person.jabatan && <span className="mt-0.5 block text-xs font-normal text-slate-400">{person.jabatan}</span>}
                        </span>
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            choices[person.id]?.modality === 'luring'
                              ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                              : 'border-brand-500/30 bg-brand-500/10 text-brand-200'
                          }`}>
                            {choices[person.id]?.modality === 'luring' ? 'Luring' : 'Daring'}
                          </span>
                          <span className="font-mono text-xs text-slate-300">{person.nip}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
                <div className="flex flex-wrap items-center gap-4 border-t border-slate-800 px-4 py-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Dokumen:</span>
                  {(['daring', 'luring'] as const).map((modality) => {
                    const count = group.modalityCounts[modality];
                    if (count === 0) return null;
                    const key = `${group.key}\u0000${modality}`;
                    const label = modality === 'daring' ? 'Daring' : 'Luring';
                    return (
                      <label key={key} className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200 sm:text-sm">
                        <input
                          type="checkbox"
                          checked={!excludedDocumentKeys.has(key)}
                          disabled={!canEditAgenda || choicesDirty || isGenerating}
                          onChange={() => onToggleDocumentDownload(key)}
                          aria-label={`Sertakan dokumen ${label} untuk ${group.unit}`}
                          className="size-4 rounded border-slate-600 bg-slate-900 accent-brand-400"
                        />
                        <span>{label} · {count} pegawai</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <span className="text-xs text-slate-400">
            {selectedGroupCount} dokumen terpilih ({selectedPersonCount} pegawai)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canEditAgenda || !choicesDirty || isSaving}
              onClick={onSaveChoices}
              aria-label={isSaving ? 'Menyimpan pilihan' : 'Simpan pilihan'}
              title={isSaving ? 'Menyimpan pilihan' : 'Simpan pilihan'}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M6 3.75h8.5L19 8.25v11.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-15a1 1 0 0 1 1-1Z" />
                <path d="M14 4v5h5" />
                <path d="m8 15 2.25 2.25L16 11.5" />
              </svg>
              <span>Simpan pilihan</span>
            </button>

            <button
              type="button"
              disabled={previewGroups.length === 0 || !canEditAgenda || choicesDirty || isGenerating || isGeneratingAppendix}
              onClick={onGenerateAppendix}
              aria-label={isGeneratingAppendix ? 'Membuat Lampiran ND Pengantar' : 'Cetak Lampiran ND Pengantar'}
              title={choicesDirty ? 'Simpan pilihan terlebih dahulu' : isGeneratingAppendix ? 'Membuat Lampiran ND Pengantar' : 'Cetak Lampiran ND Pengantar'}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 hover:text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`size-4 ${isGeneratingAppendix ? 'animate-pulse' : ''}`}>
                <path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <path d="M7 14h10v7H7zM17 11h.01" />
              </svg>
              <span>{isGeneratingAppendix ? 'Membuat lampiran…' : 'Lampiran ND Pengantar'}</span>
            </button>

            <button
              type="button"
              disabled={selectedGroupCount === 0 || !canEditAgenda || choicesDirty || isGenerating || isGeneratingAppendix}
              onClick={onGenerateDocuments}
              aria-label={isGenerating ? 'Membuat dan mengunduh dokumen' : `Buat dan unduh ${selectedGroupCount} dokumen`}
              title={isGenerating ? 'Membuat dan mengunduh dokumen' : `Buat dan unduh ${selectedGroupCount} dokumen`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
                <path d="M5 16v4h14v-4" />
              </svg>
              <span>{isGenerating ? 'Mengunduh…' : `Unduh ${selectedGroupCount} Dokumen`}</span>
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
