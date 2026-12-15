import { Spinner } from '../../../../components/Spinner';
import { OverviewMultiSelect } from '../OverviewMultiSelect';

interface UnitsTabToolbarProps {
  eselonOptions: string[];
  selectedUnitEselon: string[];
  unitSearch: string;
  isUnitLiteView: boolean;
  hasPreviousPeriod: boolean;
  hasComparisonData: boolean;
  hasDataset: boolean;
  unitExportBusy: boolean;
  onChangeSelectedUnitEselon: (values: string[]) => void;
  onChangeUnitSearch: (value: string) => void;
  onToggleLiteView: () => void;
  onResetColumnWidths: () => void;
  onOpenDatasetComparison: () => void;
  onExportUnitAnalysis: () => void;
}

export function UnitsTabToolbar({
  eselonOptions,
  selectedUnitEselon,
  unitSearch,
  isUnitLiteView,
  hasPreviousPeriod,
  hasComparisonData,
  hasDataset,
  unitExportBusy,
  onChangeSelectedUnitEselon,
  onChangeUnitSearch,
  onToggleLiteView,
  onResetColumnWidths,
  onOpenDatasetComparison,
  onExportUnitAnalysis,
}: UnitsTabToolbarProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 className="text-lg font-bold">Analisis berdasarkan Unit Eselon II</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Buka hierarki Unit Eselon II dan III untuk meninjau rincian hingga Unit Eselon IV.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <OverviewMultiSelect
          label="Eselon"
          options={eselonOptions}
          selected={selectedUnitEselon}
          onChange={onChangeSelectedUnitEselon}
          compact
        />
        <label className="relative block w-60">
          <span className="sr-only">Cari unit Eselon II, III, atau IV</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            value={unitSearch}
            onChange={(event) => onChangeUnitSearch(event.target.value)}
            maxLength={100}
            aria-label="Cari unit Eselon II, III, atau IV"
            placeholder="Cari nama unit..."
            className="input h-9 pl-9"
          />
        </label>
        <div role="group" aria-label="Aksi analisis unit" className="performance-action-toolbar inline-flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-950/60 p-1">
          <button
            type="button"
            aria-pressed={isUnitLiteView}
            onClick={onToggleLiteView}
            title={isUnitLiteView ? 'Matikan Lite View' : 'Aktifkan Lite View'}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
              isUnitLiteView ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Lite View</span>
            <span className="sr-only">{isUnitLiteView ? 'aktif' : 'nonaktif'}</span>
          </button>
          <button
            type="button"
            onClick={onResetColumnWidths}
            aria-label="Atur ulang lebar kolom"
            title="Atur ulang lebar kolom"
            className="size-8 rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mx-auto size-4">
              <path d="M4 7v5h5M20 17v-5h-5" />
              <path d="M5.5 12a7 7 0 0 1 12-4.9L20 9m-1.5 3a7 7 0 0 1-12 4.9L4 15" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onOpenDatasetComparison}
            disabled={!hasPreviousPeriod || !hasComparisonData}
            aria-label="Bandingkan seluruh dataset dengan periode sebelumnya"
            title={hasPreviousPeriod ? 'Bandingkan seluruh dataset dengan periode sebelumnya' : 'Periode sebelumnya tidak tersedia'}
            className="size-8 rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mx-auto size-4">
              <path d="M4 19V5m0 14h16" />
              <path d="M8 15v-3m4 3V7m4 8v-5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onExportUnitAnalysis}
            disabled={!hasDataset || unitExportBusy}
            aria-label={unitExportBusy ? 'Mengekspor analisis unit' : 'Unduh analisis unit sebagai Excel'}
            title={unitExportBusy ? 'Mengekspor analisis unit' : 'Unduh analisis unit sebagai Excel'}
            className="size-8 rounded-lg text-emerald-300 transition hover:bg-slate-800 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {unitExportBusy ? (
              <Spinner size="sm" />
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mx-auto size-4">
                <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13l4 4m0-4-4 4" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
