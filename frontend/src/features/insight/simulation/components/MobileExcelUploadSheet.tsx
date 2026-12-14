import type { ChangeEvent, RefObject } from 'react';
import { BottomSheet } from '../../../../components/mobile/BottomSheet';
import type { AbkMutationImportResponse } from '../../../../types';

interface MobileExcelUploadSheetProps {
  isOpen: boolean;
  onClose: () => void;
  importMode: 'append' | 'replace';
  onChangeImportMode: (mode: 'append' | 'replace') => void;
  isUploading: boolean;
  importSummary: AbkMutationImportResponse | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onDownloadTemplate: () => void;
  onExcelUpload: (event: ChangeEvent<HTMLInputElement>) => void;
}

export function MobileExcelUploadSheet({
  isOpen,
  onClose,
  importMode,
  onChangeImportMode,
  isUploading,
  importSummary,
  fileInputRef,
  onDownloadTemplate,
  onExcelUpload,
}: MobileExcelUploadSheetProps) {
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Mutasi via Excel"
      subtitle="Impor file Excel (.xlsx / .csv) berisi kolom NIP dan Unit Tujuan"
      footer={(
        <button
          type="button"
          onClick={onClose}
          className="btn-secondary min-h-[44px] w-full justify-center rounded-xl text-xs font-semibold"
        >
          Selesai
        </button>
      )}
    >
      <div className="space-y-4 text-xs">
        <div className="mobile-subcard flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-slate-300">Belum punya template?</span>
          <button
            type="button"
            onClick={onDownloadTemplate}
            className="min-h-[38px] rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-200"
          >
            Download Template
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {([
            ['append', 'Append', 'Tambah & perbarui NIP sama'],
            ['replace', 'Replace', 'Ganti seluruh daftar'],
          ] as const).map(([value, title, desc]) => {
            const active = importMode === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeImportMode(value)}
                className={`mobile-pill rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-200 ring-1 ring-sky-400/40'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300'
                }`}
              >
                <p className="font-bold">{title}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{desc}</p>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            aria-label="Upload file Excel simulasi mutasi"
            disabled={isUploading}
            onChange={onExcelUpload}
            className="block w-full text-xs text-slate-300 file:mr-3 file:min-h-[40px] file:rounded-xl file:border file:border-slate-700 file:bg-slate-950 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-200"
          />
          {isUploading && <p className="text-sky-300">Memproses file Excel…</p>}
        </div>

        {importSummary && (
          <div className="mobile-subcard space-y-2 rounded-xl border border-slate-700 bg-slate-950/90 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-100">Hasil ({importSummary.mode}):</span>
              <span className="text-emerald-300">+{importSummary.added_count} baru</span>
              <span className="text-sky-300">{importSummary.updated_count} diperbarui</span>
              <span className="text-amber-300">{importSummary.skipped_count} dilewati</span>
            </div>
            {importSummary.errors.length > 0 && (
              <div className="max-h-36 space-y-1 overflow-auto rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-[11px] text-amber-200">
                {importSummary.errors.map((errItem, idx) => (
                  <div key={`${errItem.row_number}-${idx}`}>
                    Baris {errItem.row_number} ({errItem.nip || '—'} → {errItem.target_unit || '—'}): {errItem.reason}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
