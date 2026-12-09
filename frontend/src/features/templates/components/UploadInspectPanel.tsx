import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Spinner } from '../../../components/Spinner';
import type {
  TemplateInspectionResponse,
  TemplateSlotSummary,
  TemplateVersionCreateResponse,
} from '../types';

interface UploadInspectPanelProps {
  slot: TemplateSlotSummary | null;
  inspection: TemplateInspectionResponse | null;
  isInspecting: boolean;
  isUploading: boolean;
  inspectionError: string | null;
  uploadError: string | null;
  canEdit: boolean;
  inspectFile: (slotKey: TemplateSlotSummary['slot_key'], file: File) => Promise<TemplateInspectionResponse | null>;
  uploadTemplate: (
    slotKey: TemplateSlotSummary['slot_key'],
    file: File,
    options?: { notes?: string; activate?: boolean },
  ) => Promise<TemplateVersionCreateResponse | null>;
  clearInspection: () => void;
  onPreview: () => void;
  isPreviewing: boolean;
}

export function UploadInspectPanel({
  slot,
  inspection,
  isInspecting,
  isUploading,
  inspectionError,
  uploadError,
  canEdit,
  inspectFile,
  uploadTemplate,
  clearInspection,
  onPreview,
  isPreviewing,
}: UploadInspectPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [activateAfterUpload, setActivateAfterUpload] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setSelectedFile(null);
    setNotes('');
    setActivateAfterUpload(false);
    clearInspection();
  }, [slot?.slot_key, clearInspection]);

  const inspectSelectedFile = (file: File) => {
    if (!slot) return;
    setSelectedFile(file);
    void inspectFile(slot.slot_key, file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) inspectSelectedFile(file);
  };

  const missingRequired =
    (inspection?.missing_required_placeholders.length ?? 0) > 0
    || (inspection?.missing_required_shape_ids.length ?? 0) > 0;
  const matchedRequired = inspection?.detected_placeholders
    .filter((item) => item.kind === 'required') ?? [];

  const handleUpload = async () => {
    if (!slot || !selectedFile || missingRequired) return;
    if (
      activateAfterUpload
      && inspection?.validation_status === 'warning'
      && !window.confirm('Template memiliki peringatan validasi. Tetap aktivasi versi ini?')
    ) return;
    await uploadTemplate(slot.slot_key, selectedFile, {
      notes: notes.trim() || undefined,
      activate: activateAfterUpload,
    });
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/75 shadow-lg">
      <div className="border-b border-slate-800 px-5 py-4">
        <h3 className="text-sm font-semibold text-slate-100">Unggah & Inspeksi Template</h3>
        <p className="mt-1 text-xs text-slate-400">
          {slot ? `Slot: ${slot.display_name} (${slot.file_format.toUpperCase()})` : 'Pilih slot terlebih dahulu.'}
        </p>
      </div>

      <div className="space-y-4 p-5">
        <div
          onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
          onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          className={`flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition ${
            isDragging
              ? 'border-sky-400 bg-sky-500/10'
              : 'border-slate-700 bg-slate-950/40'
          } ${!slot || !canEdit ? 'opacity-60' : ''}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={slot?.file_format === 'pptx' ? '.pptx' : '.docx'}
            className="hidden"
            disabled={!slot || !canEdit}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) inspectSelectedFile(file);
            }}
          />
          {isInspecting ? (
            <Spinner size="sm" label="Memeriksa template…" />
          ) : (
            <>
              <p className="text-xs text-slate-300">
                Seret file <strong>.{slot?.file_format ?? 'docx/pptx'}</strong> ke sini
              </p>
              <button
                type="button"
                disabled={!slot || !canEdit}
                onClick={() => inputRef.current?.click()}
                className="btn-secondary mt-3 !rounded-xl !px-3 !py-1.5 text-xs"
              >
                Pilih File
              </button>
            </>
          )}
        </div>

        {(inspectionError || uploadError) && (
          <p className="rounded-xl border border-rose-700/50 bg-rose-900/20 px-3 py-2 text-xs text-rose-200" role="alert">
            {inspectionError ?? uploadError}
          </p>
        )}

        {selectedFile && !inspection && !isInspecting && (
          <p className="text-xs text-slate-400">File dipilih: {selectedFile.name}</p>
        )}

        {inspection && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {matchedRequired.map((item) => (
                <span key={item.token} className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  Cocok: {item.token}
                </span>
              ))}
              {inspection.missing_required_placeholders.map((token) => (
                <span key={token} className="rounded-full border border-rose-700/50 bg-rose-900/30 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
                  Wajib hilang: {token}
                </span>
              ))}
              {inspection.missing_required_shape_ids.map((shapeId) => (
                <span key={shapeId} className="rounded-full border border-rose-700/50 bg-rose-900/30 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
                  Shape wajib hilang: {shapeId}
                </span>
              ))}
              {inspection.warnings.map((warning) => (
                <span key={warning} className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                  Peringatan: {warning}
                </span>
              ))}
            </div>

            {canEdit && (
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <input
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  className="input py-2 text-xs"
                  placeholder="Catatan versi (opsional)"
                  maxLength={2000}
                />
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={activateAfterUpload}
                    disabled={missingRequired}
                    onChange={(event) => setActivateAfterUpload(event.target.checked)}
                    className="h-4 w-4 accent-sky-500"
                  />
                  Aktifkan setelah unggah
                </label>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={!slot || isPreviewing}
            onClick={onPreview}
            className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold disabled:opacity-50"
          >
            Pratinjau
          </button>
          {canEdit && (
            <button
              type="button"
              disabled={!selectedFile || !inspection || missingRequired || isUploading}
              onClick={() => void handleUpload()}
              className="btn-primary !rounded-xl !px-4 !py-2 text-xs font-semibold disabled:opacity-50"
            >
              {isUploading ? 'Mengunggah…' : 'Unggah Versi'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
