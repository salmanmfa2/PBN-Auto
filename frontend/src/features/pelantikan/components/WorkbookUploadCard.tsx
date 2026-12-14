import type { PelantikanAgendaDetail, PelantikanImportStrategy } from '../../../types';

interface WorkbookUploadCardProps {
  agenda: PelantikanAgendaDetail | null;
  canEditAgenda: boolean;
  isEditingAgenda: boolean;
  isSaving: boolean;
  isLoadingSheets: boolean;
  isUploading: boolean;
  selectedFile: File | null;
  availableSheets: string[];
  selectedSheet: string;
  selectedSheets: string[];
  importStrategy: PelantikanImportStrategy;
  onChangeStrategy: (strategy: PelantikanImportStrategy) => void;
  onSelectFile: (file: File | null) => void;
  onSelectSheet: (sheet: string) => void;
  onToggleSheet: (sheet: string, checked: boolean) => void;
  onUpload: () => void;
}

function getUploadButtonLabel(
  isUploading: boolean,
  importStrategy: PelantikanImportStrategy,
): string {
  if (isUploading) return 'Memproses…';
  switch (importStrategy) {
    case 'selected_sheets': return 'Gabungkan sheet pilihan';
    case 'isolated_sheets': return 'Proses sheet terpisah';
    case 'single_sheet': return 'Proses satu sheet';
    default: return 'Gabungkan semua sheet';
  }
}

export function WorkbookUploadCard({
  agenda,
  canEditAgenda,
  isEditingAgenda,
  isSaving,
  isLoadingSheets,
  isUploading,
  selectedFile,
  availableSheets,
  selectedSheet,
  selectedSheets,
  importStrategy,
  onChangeStrategy,
  onSelectFile,
  onSelectSheet,
  onToggleSheet,
  onUpload,
}: WorkbookUploadCardProps) {
  const isUploadDisabled = (
    !selectedFile
    || !availableSheets.length
    || (importStrategy === 'selected_sheets' && selectedSheets.length === 0)
    || (importStrategy === 'single_sheet' && !selectedSheet)
    || isLoadingSheets
    || isUploading
    || isSaving
    || isEditingAgenda
    || !canEditAgenda
  );

  return (
    <section className="pel-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Unggah dan Cocokkan Pegawai</h2>
          <p className="mt-1 max-w-4xl text-xs leading-relaxed text-slate-400">
            Baris ketiga digunakan sebagai header. Baris tanpa isi pada kolom Nama/NIP dilewati,
            lalu NIP diambil dari baris terakhir kolom tersebut. Kolom No, Nama/NIP,
            Jabatan Saat ini, dan Usul Jabatan Baru hanya menjadi referensi pratinjau; dokumen
            memakai Jabatan saat ini dari database. Semua sheet diperiksa; sheet kosong atau tanpa kolom roster wajib dilewati dan dilaporkan.
          </p>
        </div>
        {agenda?.uploaded_filename && (
          <span className="rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-1.5 text-xs text-slate-300">
            File terakhir: <span className="font-medium text-slate-100">{agenda.uploaded_filename}</span>
            {agenda.uploaded_sheet ? ` · Sheet: ${agenda.uploaded_sheet}` : ''}
          </span>
        )}
      </div>

      <div className="pel-subpanel mt-4 rounded-xl border border-slate-800 bg-slate-950/45 p-4">
        <div className="mb-4 max-w-xl">
          <label
            htmlFor="experimental-import-strategy"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Cara memproses sheet
          </label>
          <select
            id="experimental-import-strategy"
            value={importStrategy}
            onChange={(event) => onChangeStrategy(event.target.value as PelantikanImportStrategy)}
            disabled={!canEditAgenda || isUploading || isLoadingSheets || isEditingAgenda}
            className="input w-full"
          >
            <option value="all_sheets">Gabungkan semua sheet roster</option>
            <option value="selected_sheets">Pilih beberapa sheet lalu gabungkan</option>
            <option value="isolated_sheets">Proses semua sheet secara terpisah</option>
            <option value="single_sheet">Pilih dan proses satu sheet</option>
          </select>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="file"
            accept=".xlsx,.xls"
            aria-label="Pilih workbook Excel"
            disabled={!canEditAgenda || isLoadingSheets || isUploading || isEditingAgenda}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              event.currentTarget.value = '';
              onSelectFile(file);
            }}
            className="block min-w-0 flex-1 text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-100 hover:file:bg-slate-700"
          />
          <button
            type="button"
            disabled={isUploadDisabled}
            onClick={onUpload}
            className="btn-primary shrink-0"
          >
            {getUploadButtonLabel(isUploading, importStrategy)}
          </button>
        </div>

        {selectedFile && (
          <p className="mt-2.5 text-xs text-slate-400">
            Workbook dipilih: <span className="font-mono text-slate-200">{selectedFile.name}</span>
          </p>
        )}

        {importStrategy === 'selected_sheets' && availableSheets.length > 0 && (
          <fieldset className="mt-4 max-w-xl">
            <legend className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Sheet yang digabung
            </legend>
            <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              {availableSheets.map((sheet) => (
                <label key={sheet} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={selectedSheets.includes(sheet)}
                    onChange={(event) => onToggleSheet(sheet, event.target.checked)}
                    disabled={!canEditAgenda || isUploading || isLoadingSheets}
                    className="size-4 accent-cyan-500"
                  />
                  <span>{sheet}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {importStrategy === 'single_sheet' && availableSheets.length > 0 && (
          <div className="mt-4 max-w-xl">
            <label
              htmlFor="experimental-single-sheet"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Sheet workbook
            </label>
            <select
              id="experimental-single-sheet"
              value={selectedSheet}
              onChange={(event) => onSelectSheet(event.target.value)}
              disabled={!canEditAgenda || isUploading || isLoadingSheets}
              className="input w-full"
            >
              {availableSheets.length > 1 && <option value="">Pilih satu sheet</option>}
              {availableSheets.map((sheet) => (
                <option key={sheet} value={sheet}>{sheet}</option>
              ))}
            </select>
          </div>
        )}

        {['all_sheets', 'isolated_sheets'].includes(importStrategy) && availableSheets.length > 0 && (
          <p className="mt-3 text-xs text-slate-400">
            {importStrategy === 'isolated_sheets'
              ? `Semua ${availableSheets.length} sheet roster diproses terpisah; peserta dari sheet berbeda tidak digabung dalam dokumen yang sama.`
              : `Semua ${availableSheets.length} sheet akan diperiksa dan sheet roster valid digabungkan.`}
          </p>
        )}
      </div>
    </section>
  );
}
