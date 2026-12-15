import type { RefObject } from 'react';
import { Spinner } from '../../../components/Spinner';
import type {
  PerformanceEmployeeSource,
  PerformanceEmployeeSourceOption,
  PerformanceUploadValidation,
} from '../api/performanceTypes';
import { getPerformanceEmployeeSourceLabel } from '../utils/performanceConstants';

interface FullDatasetUploadPanelProps {
  quarter: string;
  year: string;
  fullFile: File | null;
  fullFileInputRef: RefObject<HTMLInputElement | null>;
  fullEmployeeSource: PerformanceEmployeeSource;
  performanceEmployeeSources: PerformanceEmployeeSourceOption[];
  fullValidation: PerformanceUploadValidation | null;
  fullBusy: boolean;
  fullError: string | null;
  fullNotice: string | null;
  onChangeQuarter: (quarter: string) => void;
  onChangeYear: (year: string) => void;
  onChangeSource: (source: PerformanceEmployeeSource) => void;
  onSelectFile: (file: File | null) => void;
  onValidate: () => void;
  onReplace: () => void;
}

export function FullDatasetUploadPanel({
  quarter,
  year,
  fullFile,
  fullFileInputRef,
  fullEmployeeSource,
  performanceEmployeeSources,
  fullValidation,
  fullBusy,
  fullError,
  fullNotice,
  onChangeQuarter,
  onChangeYear,
  onChangeSource,
  onSelectFile,
  onValidate,
  onReplace,
}: FullDatasetUploadPanelProps) {
  return (
    <div className="perf-subcard rounded-2xl border border-slate-700/80 bg-slate-950/40 p-5">
      <h3 className="text-base font-semibold">Unggah Dataset Lengkap</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-400">
        Unggahan mengganti data hanya untuk periode yang dipilih; periode lain tetap tersimpan. Gunakan CSV contoh; NIP boleh 16 atau 18 digit.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_140px]">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
          Periode
          <select
            value={quarter}
            disabled={fullBusy}
            onChange={(event) => onChangeQuarter(event.target.value)}
            className="input mt-1.5 w-36 normal-case"
          >
            <option value="Q1">Triwulan I</option>
            <option value="Q2">Triwulan II</option>
            <option value="Q3">Triwulan III</option>
            <option value="Q4">Triwulan IV</option>
          </select>
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
          Tahun
          <input
            type="number"
            min={2000}
            max={2100}
            value={year}
            disabled={fullBusy}
            onChange={(event) => onChangeYear(event.target.value)}
            className="input mt-1.5 normal-case"
          />
        </label>
      </div>
      <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-slate-400">
        Referensi Pegawai untuk Pencocokan NIP
        <select
          value={fullEmployeeSource}
          disabled={fullBusy}
          onChange={(event) => {
            const selectedSource = performanceEmployeeSources.find(
              (source) => source.value === event.target.value,
            )?.value;
            if (selectedSource) onChangeSource(selectedSource);
          }}
          className="input mt-1.5 normal-case"
        >
          {performanceEmployeeSources.map((source) => (
            <option key={source.value} value={source.value}>{source.label}</option>
          ))}
        </select>
        <span className="mt-1 block text-[11px] font-normal normal-case text-slate-400">
          Nama, eselon, dan unit dari sumber ini disimpan pada periode yang diunggah dan dipakai di tab analisis.
        </span>
      </label>
      <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-slate-400">
        File CSV
        <input
          ref={fullFileInputRef}
          type="file"
          accept=".csv,text/csv"
          disabled={fullBusy}
          onChange={(event) => onSelectFile(event.target.files?.[0] ?? null)}
          className="mt-1.5 block w-full text-sm normal-case text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-medium file:text-slate-100 hover:file:bg-slate-700"
        />
      </label>
      {fullError && <p role="alert" className="mt-3 break-words text-sm text-rose-300">{fullError}</p>}
      {fullNotice && <p role="status" className="mt-3 text-sm text-emerald-300">{fullNotice}</p>}
      {fullValidation && (
        <div className="mt-3 space-y-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
          <p role="status" className="font-semibold text-emerald-300">
            Valid: {fullValidation.row_count} pegawai · {fullValidation.period} · {getPerformanceEmployeeSourceLabel(fullEmployeeSource)}
          </p>
          {fullValidation.unidentified_count > 0 && (
            <p className="text-amber-300">
              {fullValidation.unidentified_count} NIP tidak cocok dengan sumber pegawai dan akan dikelompokkan sebagai Unidentified.
            </p>
          )}
          {fullValidation.normalized_penalty_count > 0 && (
            <p className="text-amber-300">
              {fullValidation.normalized_penalty_count} nilai Hukdis/Dampak positif akan disimpan sebagai potongan negatif.
            </p>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onValidate} disabled={!fullFile || fullBusy} className="btn-secondary">
          {fullBusy ? <Spinner size="sm" label="Memvalidasi…" /> : 'Validasi CSV'}
        </button>
        {fullValidation && (
          <button type="button" onClick={onReplace} disabled={fullBusy} className="btn-primary">
            Simpan Dataset Periode
          </button>
        )}
      </div>
    </div>
  );
}
