interface EmployeesStatusBannersProps {
  recordsExportError: string | null;
  recordColumnWidthError: string | null;
  performanceCacheWarning: string | null;
  recordsFromCache: boolean;
  correctionEditNotice: string | null;
  recordMutationNotice: string | null;
  formulaRestoreNotice: string | null;
  formulaRestoreError: string | null;
  batchCorrectionNotice: string | null;
  recordError: string | null;
}

export function EmployeesStatusBanners({
  recordsExportError,
  recordColumnWidthError,
  performanceCacheWarning,
  recordsFromCache,
  correctionEditNotice,
  recordMutationNotice,
  formulaRestoreNotice,
  formulaRestoreError,
  batchCorrectionNotice,
  recordError,
}: EmployeesStatusBannersProps) {
  return (
    <>
      {recordsExportError && <p role="alert" className="mt-3 break-words text-sm text-rose-300">{recordsExportError}</p>}
      {recordColumnWidthError && <p role="alert" className="mt-3 break-words text-sm text-amber-300">{recordColumnWidthError}</p>}
      {performanceCacheWarning && <p role="alert" className="mt-3 break-words text-sm text-amber-300">Cache browser: {performanceCacheWarning}</p>}
      {recordsFromCache && (
        <p role="status" className="mt-3 text-xs text-slate-400">
          Menampilkan data tersimpan di browser sambil memeriksa pembaruan dari server.
        </p>
      )}
      {correctionEditNotice && <p role="status" className="mt-3 break-words text-sm text-emerald-300">{correctionEditNotice}</p>}
      {recordMutationNotice && <p role="status" className="mt-3 break-words text-sm text-emerald-300">{recordMutationNotice}</p>}
      {formulaRestoreNotice && <p role="status" className="mt-3 break-words text-sm text-emerald-300">{formulaRestoreNotice}</p>}
      {formulaRestoreError && <p role="alert" className="mt-3 break-words text-sm text-rose-300">{formulaRestoreError}</p>}
      {batchCorrectionNotice && <p role="status" className="mt-3 break-words text-sm text-emerald-300">{batchCorrectionNotice}</p>}
      {recordError && <p role="alert" className="mt-4 break-words text-sm text-rose-300">{recordError}</p>}
    </>
  );
}
