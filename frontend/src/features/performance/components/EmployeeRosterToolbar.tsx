import { Spinner } from '../../../components/Spinner';
import { ToolbarButton, ToolbarIcon } from './ToolbarButton';

type EmployeeRosterToolbarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  canEdit: boolean;
  hasPeriod: boolean;
  isLoading: boolean;
  hasActiveFilters: boolean;
  isLiteView: boolean;
  isCorrectionLogOpen: boolean;
  isBatchBusy: boolean;
  isRestoreBusy: boolean;
  isResyncBusy: boolean;
  isExporting: boolean;
  onAdd: () => void;
  onBatchCorrection: () => void;
  onCorrectionLog: () => void;
  onRestoreFormulas: () => void;
  onResync: () => void;
  onToggleLiteView: () => void;
  onResetColumnWidths: () => void;
  onClearFilters: () => void;
  onWildcardCompare: () => void;
  onExport: () => void;
};

const RESYNC_TITLE =
  'Hitung ulang NKP Perhitungan, Status, dan NKP Akhir dari nilai database saat ini (mis. setelah ubah nilai_koreksi via SQL)';

export function EmployeeRosterToolbar({
  search,
  onSearchChange,
  canEdit,
  hasPeriod,
  isLoading,
  hasActiveFilters,
  isLiteView,
  isCorrectionLogOpen,
  isBatchBusy,
  isRestoreBusy,
  isResyncBusy,
  isExporting,
  onAdd,
  onBatchCorrection,
  onCorrectionLog,
  onRestoreFormulas,
  onResync,
  onToggleLiteView,
  onResetColumnWidths,
  onClearFilters,
  onWildcardCompare,
  onExport,
}: EmployeeRosterToolbarProps) {
  const noPeriod = !hasPeriod;
  const maintenanceLocked = noPeriod || isLoading || isRestoreBusy || isResyncBusy;
  const exportLabel = isExporting
    ? 'Mengekspor daftar pegawai'
    : 'Unduh daftar pegawai sebagai Excel';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Data Hasil Ekstraksi Pegawai</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Menampilkan seluruh kolom sumber, hasil perhitungan NPK, koreksi, unit, eselon, dan status.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <ToolbarIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5" />
          </ToolbarIcon>
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            maxLength={100}
            aria-label="Cari Nama atau NIP"
            placeholder="Masukkan nama atau NIP..."
            className="input h-9 pl-9"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {canEdit && (
          <div role="group" aria-label="Aksi pengelolaan pegawai" className="flex flex-wrap items-center gap-2">
            <ToolbarButton
              tone="primary"
              onClick={onAdd}
              disabled={noPeriod || isLoading}
              icon={<path d="M5 12h14M12 5v14" />}
            >
              Tambah Pegawai
            </ToolbarButton>
            <ToolbarButton
              onClick={onBatchCorrection}
              disabled={noPeriod || isBatchBusy}
              title="Batch input koreksi dari file Excel"
              icon={(
                <>
                  <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
                  <path d="M5 16v4h14v-4" />
                </>
              )}
            >
              Batch input koreksi
            </ToolbarButton>
            <ToolbarButton
              onClick={onCorrectionLog}
              aria-pressed={isCorrectionLogOpen}
              aria-label="Buka Koreksi Edit Log"
              title="Buka Koreksi Edit Log"
              tone={isCorrectionLogOpen ? 'pressed' : 'neutral'}
              icon={(
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2M4 5l2-2" />
                </>
              )}
            >
              Koreksi Edit Log
            </ToolbarButton>
            <ToolbarButton
              onClick={onResync}
              disabled={maintenanceLocked}
              title={RESYNC_TITLE}
              icon={isResyncBusy ? undefined : (
                <>
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5" />
                </>
              )}
            >
              {isResyncBusy ? <Spinner size="sm" label="Menghitung ulang…" /> : 'Resync Skor'}
            </ToolbarButton>
            <ToolbarButton
              tone="warning"
              onClick={onRestoreFormulas}
              disabled={maintenanceLocked}
              icon={isRestoreBusy ? undefined : (
                <>
                  <path d="M9 14 4 9l5-5" />
                  <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" />
                </>
              )}
            >
              {isRestoreBusy ? <Spinner size="sm" label="Memulihkan…" /> : 'Pulihkan Formula Asli'}
            </ToolbarButton>
          </div>
        )}

        <div role="group" aria-label="Tampilan dan ekspor pegawai" className="ml-auto flex flex-wrap items-center gap-2">
          <ToolbarButton
            aria-pressed={isLiteView}
            onClick={onToggleLiteView}
            title={isLiteView ? 'Matikan Lite View' : 'Aktifkan Lite View'}
            tone={isLiteView ? 'pressed' : 'neutral'}
            icon={(
              <>
                <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          >
            Lite View
          </ToolbarButton>
          <ToolbarButton
            iconOnly
            onClick={onResetColumnWidths}
            aria-label="Atur ulang lebar kolom daftar pegawai"
            title="Atur ulang lebar kolom daftar pegawai"
            icon={(
              <>
                <path d="M4 7v5h5M20 17v-5h-5" />
                <path d="M5.5 12a7 7 0 0 1 12-4.9L20 9m-1.5 3a7 7 0 0 1-12 4.9L4 15" />
              </>
            )}
          />
          <ToolbarButton
            iconOnly
            onClick={onClearFilters}
            disabled={!hasActiveFilters}
            aria-label="Bersihkan pencarian dan filter"
            title="Bersihkan pencarian dan filter"
            icon={(
              <>
                <path d="M4 6h16M7 6l1 14h8l1-14M9 6V4h6v2" />
                <path d="m10 10 4 4m0-4-4 4" />
              </>
            )}
          />
          <ToolbarButton
            onClick={onWildcardCompare}
            disabled={noPeriod}
            title="Bandingkan daftar pegawai dengan CSV Kinerja acak"
            icon={<path d="M4 7h10m0 0-3-3m3 3-3 3M20 17H10m0 0 3-3m-3 3 3 3" />}
          >
            Wildcard Compare
          </ToolbarButton>
          <ToolbarButton
            iconOnly
            onClick={onExport}
            disabled={noPeriod || isExporting}
            aria-label={exportLabel}
            title={exportLabel}
            icon={isExporting ? undefined : <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13l4 4m0-4-4 4" />}
          >
            {isExporting && <Spinner size="sm" />}
          </ToolbarButton>
        </div>
      </div>
    </div>
  );
}
