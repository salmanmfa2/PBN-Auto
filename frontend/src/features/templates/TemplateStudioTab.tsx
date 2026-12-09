import { useEffect, useState } from 'react';
import { Spinner } from '../../components/Spinner';
import { SlotSelector } from './components/SlotSelector';
import { UploadInspectPanel } from './components/UploadInspectPanel';
import { VersionHistoryTable } from './components/VersionHistoryTable';
import { PreviewSummaryModal } from './components/PreviewSummaryModal';
import { useTemplateStudio } from './hooks/useTemplateStudio';

interface TemplateStudioTabProps {
  canEdit: boolean;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function TemplateStudioTab({ canEdit }: TemplateStudioTabProps) {
  const studio = useTemplateStudio();
  const { selectedSlotKey, slots, loadSlotDetail } = studio;
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewVersionId, setPreviewVersionId] = useState<number | undefined>();

  useEffect(() => {
    if (!selectedSlotKey && slots.length > 0) {
      void loadSlotDetail(slots[0].slot_key);
    }
  }, [selectedSlotKey, slots, loadSlotDetail]);

  const openPreview = async (versionId?: number, file?: File) => {
    if (!studio.selectedSlotKey) return;
    setPreviewVersionId(versionId);
    setPreviewOpen(true);
    await studio.previewSummaryTemplate(studio.selectedSlotKey, {
      ...(versionId !== undefined ? { versionId } : {}),
      ...(file ? { file } : {}),
    });
  };

  const downloadPreview = async (versionId?: number, file?: File) => {
    if (!studio.selectedSlotKey) return;
    const response = await studio.previewDownloadTemplate(studio.selectedSlotKey, {
      ...(versionId !== undefined ? { versionId } : {}),
      ...(file ? { file } : {}),
    });
    if (response) downloadBlob(response.blob, response.filename);
  };

  const closePreview = () => {
    setPreviewOpen(false);
    setPreviewVersionId(undefined);
    studio.clearPreview();
  };

  const selectedSlot = studio.slots.find(
    (slot) => slot.slot_key === studio.selectedSlotKey,
  ) ?? studio.selectedSlotDetail?.slot ?? null;

  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-slate-800 bg-slate-900/75 px-6 py-5 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Template Studio</h2>
            <p className="mt-1 text-xs text-slate-400">
              Kelola template Word dan PowerPoint beserta versi aktifnya tanpa mengubah kode aplikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void studio.reloadSlots()}
            disabled={studio.isLoadingSlots}
            className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold disabled:opacity-50"
          >
            {studio.isLoadingSlots ? 'Memuat…' : 'Muat Ulang'}
          </button>
        </div>
      </header>

      {studio.error && (
        <p className="rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-xs text-rose-200" role="alert">
          {studio.error}
        </p>
      )}

      {studio.isLoadingSlots && studio.slots.length === 0 ? (
        <div className="flex justify-center py-12">
          <Spinner size="md" label="Memuat daftar template…" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <SlotSelector
              slots={studio.slots}
              selectedSlotKey={studio.selectedSlotKey}
              storageConfigured={studio.storageConfigured}
              isLoading={studio.isLoadingSlots}
              onSelect={(slotKey) => void studio.loadSlotDetail(slotKey)}
            />
          </div>

          <div className="space-y-6 lg:col-span-9">
            <UploadInspectPanel
              slot={selectedSlot}
              inspection={studio.inspection}
              isInspecting={studio.isInspecting}
              isUploading={studio.isUploading}
              inspectionError={studio.inspectionError}
              uploadError={studio.uploadError}
              canEdit={canEdit}
              inspectFile={studio.inspectTemplateFile}
              uploadTemplate={studio.uploadTemplateVersion}
              clearInspection={studio.clearInspection}
              onPreview={() => void openPreview()}
              isPreviewing={studio.isPreviewing}
            />

            <VersionHistoryTable
              slot={selectedSlot}
              detail={studio.selectedSlotDetail}
              canEdit={canEdit}
              isLoading={studio.isLoadingDetail}
              isActivating={studio.isActivating}
              isResetting={studio.isResetting}
              isDeleting={studio.isDeleting}
              actionError={studio.actionError}
              activateTemplate={studio.activateTemplateVersion}
              deleteTemplate={studio.deleteTemplateVersion}
              resetToDefault={studio.resetToDefault}
              downloadVersion={studio.downloadTemplateVersion}
              onPreviewVersion={(versionId) => void openPreview(versionId)}
            />
          </div>
        </div>
      )}

      <PreviewSummaryModal
        open={previewOpen}
        summary={studio.previewSummary}
        isLoading={studio.isPreviewing}
        error={studio.previewError}
        onClose={closePreview}
        onDownload={() => void downloadPreview(previewVersionId)}
      />
    </section>
  );
}
