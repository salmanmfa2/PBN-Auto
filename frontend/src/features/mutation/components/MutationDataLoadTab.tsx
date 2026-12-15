import type { ReactNode } from 'react';
import type { DatasetPreview, MutationLookupResponse } from '../../../types';
import {
  MANUAL_CATEGORY_COLUMN,
  MUTATION_CATEGORY_OPTIONS,
  UNIDENTIFIED_CATEGORY,
} from '../utils/mutationHelpers';
import { MutationPreviewTable } from './MutationPreviewTable';
import { MutationPreviewModal } from './MutationPreviewModal';

interface MutationDataLoadTabProps {
  workspaceError: string | null;
  datasetError: string | null;
  datasetStatus: string;
  activeAutoCleanMode: string | null;
  cleaningMode: string;
  rawPreview: DatasetPreview | null;
  workspacePreview: DatasetPreview | null;
  lookupLoading: boolean;
  lookupResult: MutationLookupResponse | null;
  approved: boolean;
  showPreviewPopup: boolean;
  manualCategoryDrafts: Record<number, string>;
  categorySaving: boolean;
  categorySaveMessage: string | null;
  onUpload: (file: File | undefined) => void;
  onOpenPreviewPopup: () => void;
  onClosePreviewPopup: () => void;
  onToggleApproved: (next: boolean) => void;
  onUpdateManualCategory: (rowIndex: number, value: string) => void;
  onSaveManualCategories: () => void;
}

/** Step 3 Data Load tab handling upload, cleaning status, NIP lookup, and manual categories. */
export function MutationDataLoadTab({
  workspaceError,
  datasetError,
  datasetStatus,
  activeAutoCleanMode,
  cleaningMode,
  rawPreview,
  workspacePreview,
  lookupLoading,
  lookupResult,
  approved,
  showPreviewPopup,
  manualCategoryDrafts,
  categorySaving,
  categorySaveMessage,
  onUpload,
  onOpenPreviewPopup,
  onClosePreviewPopup,
  onToggleApproved,
  onUpdateManualCategory,
  onSaveManualCategories,
}: MutationDataLoadTabProps) {
  const renderLoadedCell = (
    row: Record<string, unknown>,
    column: string,
    rowIndex: number,
  ): ReactNode | undefined => {
    if (column !== 'Kategori') return undefined;

    const savedManualCategory = row[MANUAL_CATEGORY_COLUMN];
    const savedCategory = MUTATION_CATEGORY_OPTIONS.find(
      (category) => category === savedManualCategory,
    );
    const displayedCategory = MUTATION_CATEGORY_OPTIONS.find(
      (category) => category === row[column],
    );
    const selectedCategory = manualCategoryDrafts[rowIndex]
      ?? savedCategory
      ?? displayedCategory
      ?? '';
    return (
      <select
        aria-label={`Pilih kategori untuk baris ${rowIndex + 1}`}
        value={selectedCategory}
        disabled={categorySaving}
        onChange={(event) => onUpdateManualCategory(rowIndex, event.target.value)}
        className="min-w-52 rounded-md border border-surface-600 bg-surface-950 px-2 py-1 text-xs text-slate-200"
      >
        <option value="">{UNIDENTIFIED_CATEGORY}</option>
        {MUTATION_CATEGORY_OPTIONS.map((category) => (
          <option key={category} value={category}>{category}</option>
        ))}
      </select>
    );
  };

  return (
    <div
      id="mutation-panel-data-load"
      role="tabpanel"
      aria-labelledby="mutation-tab-data-load"
      className="space-y-4"
    >
      <section className="rounded-xl border border-surface-700 bg-surface-900 p-4">
        <label className="block text-sm font-medium text-slate-300" htmlFor="mutation-upload">
          Unggah CSV atau Excel
        </label>
        <input
          id="mutation-upload"
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.currentTarget.value = '';
            onUpload(file);
          }}
          className="mt-3 block w-full rounded-lg border border-surface-700 bg-surface-950 px-3 py-2 text-sm text-slate-300 file:mr-4 file:border-0 file:bg-brand-500 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
        />
      </section>

      {workspaceError && (
        <div role="alert" className="rounded-xl border border-rose-700/50 bg-rose-950/20 p-4 text-sm text-rose-200">
          {workspaceError}
        </div>
      )}

      {datasetError && (
        <div role="alert" className="rounded-xl border border-rose-700/50 bg-rose-950/20 p-4 text-sm text-rose-200">
          {datasetError}
        </div>
      )}

      {(datasetStatus === 'uploading' || datasetStatus === 'cleaning') && (
        <div className="rounded-xl border border-surface-700 bg-surface-900 p-4 text-sm text-slate-300">
          {datasetStatus === 'uploading' ? 'Mengunggah data…' : `Membersihkan data dengan ${cleaningMode}…`}
        </div>
      )}

      {rawPreview && (
        <button
          type="button"
          onClick={onOpenPreviewPopup}
          className="w-full rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:border-brand-500/50 hover:bg-brand-500/15"
        >
          Buka popup preview raw & cleaned
        </button>
      )}

      {workspacePreview && activeAutoCleanMode === cleaningMode && (
        <section className="rounded-xl border border-surface-700 bg-surface-900 p-4">
          <h3 className="text-sm font-semibold text-slate-200">Pengecekan lookup dt_employee</h3>
          {lookupLoading ? (
            <p className="mt-2 text-sm text-slate-400">Memeriksa NIP pada basis data…</p>
          ) : lookupResult ? (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-emerald-700/40 bg-emerald-950/20 p-3">
                <p className="text-xs text-slate-400">Cocok</p>
                <p className="mt-1 text-lg font-semibold text-emerald-300">{lookupResult.matched_count}</p>
              </div>
              <div className="rounded-lg border border-amber-700/40 bg-amber-950/20 p-3">
                <p className="text-xs text-slate-400">Tidak ditemukan</p>
                <p className="mt-1 text-lg font-semibold text-amber-300">{lookupResult.unmatched_count}</p>
              </div>
              <div className="rounded-lg border border-slate-700 bg-surface-950 p-3">
                <p className="text-xs text-slate-400">NIP tidak valid</p>
                <p className="mt-1 text-lg font-semibold text-slate-200">{lookupResult.invalid_count}</p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-400">Menunggu hasil cleaning.</p>
          )}
        </section>
      )}

      {workspacePreview && activeAutoCleanMode === cleaningMode && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-500/30 bg-brand-500/10 p-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              {approved ? 'Data siap digunakan' : 'Persetujuan preview cleaned'}
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              {approved
                ? `${workspacePreview.row_count} baris berhasil dimuat sebagai tabel.`
                : 'Periksa hasil pembersihan sebelum memuat tabel akhir.'}
            </p>
          </div>
          {!approved ? (
            <button type="button" onClick={() => onToggleApproved(true)} className="btn-primary">
              Setujui & Muat Data
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleApproved(false)}
              className="rounded-lg border border-surface-700 px-3 py-2 text-sm text-slate-300 hover:bg-surface-800"
            >
              Tinjau ulang
            </button>
          )}
        </section>
      )}

      {approved && workspacePreview && lookupLoading && (
        <section className="rounded-xl border border-surface-700 bg-surface-900 p-4 text-sm text-slate-300">
          Menyelaraskan kategori dan masa jabatan dengan data pegawai…
        </section>
      )}

      {approved && workspacePreview && lookupResult && !lookupLoading && (
        <>
          {Object.keys(manualCategoryDrafts).length > 0 && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <p className="text-sm text-slate-200">
                {Object.keys(manualCategoryDrafts).length} pilihan kategori belum disimpan.
              </p>
              <button
                type="button"
                onClick={onSaveManualCategories}
                disabled={categorySaving}
                className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {categorySaving ? 'Menyimpan…' : 'Simpan kategori'}
              </button>
            </section>
          )}
          {categorySaveMessage && (
            <p role="status" className="text-sm text-emerald-300">
              {categorySaveMessage}
            </p>
          )}
          <MutationPreviewTable
            title="Tabel data yang dimuat"
            preview={workspacePreview}
            emptyMessage="Data belum tersedia."
            renderCell={renderLoadedCell}
          />
        </>
      )}

      <MutationPreviewModal
        isOpen={showPreviewPopup}
        rawPreview={rawPreview}
        cleanedPreview={activeAutoCleanMode ? workspacePreview : null}
        cleaningMode={cleaningMode}
        onClose={onClosePreviewPopup}
      />
    </div>
  );
}
