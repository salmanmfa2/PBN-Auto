import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createPerformanceRecord,
  getPerformanceRecordAudit,
  getPerformanceRecordFilterOptions,
  getPerformanceReferenceEmployee,
  updatePerformanceRecord,
} from '../../features/performance/api/performanceApi';
import type {
  PerformanceFormula,
  PerformanceRecord,
  PerformanceRecordAuditEntry,
  PerformanceRecordFilterOptions,
  PerformanceRecordMutationRequest,
  PerformanceRecordMutationResponse,
  PerformanceRecordSourceMode,
  PerformanceReferenceEmployee,
} from '../../features/performance/api/performanceTypes';
import { Spinner } from '../Spinner';

type NumericField =
  | 'nhk'
  | 'npk'
  | 'nhk_kalibrasi'
  | 'npk_kalibrasi'
  | 'nkp_awal'
  | 'nilai_hukuman_disiplin'
  | 'nilai_dampak_pelanggaran_disiplin'
  | 'nilai_dampak_perilaku'
  | 'nilai_koreksi'
  | 'nko';

type TextField =
  | 'rating_hasil_kerja_awal'
  | 'rating_perilaku_kerja_awal'
  | 'predikat_kinerja_awal'
  | 'rating_hasil_kerja'
  | 'rating_perilaku_kerja'
  | 'predikat_kinerja';

type ProfileField =
  | 'unit_eselon_ii'
  | 'unit_eselon_iii'
  | 'unit_eselon_iv'
  | 'eselon';

const NUMERIC_FIELDS: Array<{ key: NumericField; label: string }> = [
  { key: 'nhk', label: 'NHK' },
  { key: 'npk', label: 'NPK' },
  { key: 'nhk_kalibrasi', label: 'NHK Kalibrasi' },
  { key: 'npk_kalibrasi', label: 'NPK Kalibrasi' },
  { key: 'nkp_awal', label: 'NKP Awal' },
  { key: 'nilai_hukuman_disiplin', label: 'Nilai Hukuman Disiplin' },
  { key: 'nilai_dampak_pelanggaran_disiplin', label: 'Nilai Dampak Pelanggaran Disiplin' },
  { key: 'nilai_dampak_perilaku', label: 'Nilai Dampak Perilaku' },
  { key: 'nilai_koreksi', label: 'Nilai Koreksi' },
  { key: 'nko', label: 'NKO' },
];

const PROFILE_FIELDS: Array<{ key: ProfileField; label: string }> = [
  { key: 'unit_eselon_ii', label: 'Unit Eselon II' },
  { key: 'unit_eselon_iii', label: 'Unit Eselon III' },
  { key: 'unit_eselon_iv', label: 'Unit Eselon IV' },
  { key: 'eselon', label: 'Eselon' },
];

const TEXT_FIELDS: Array<{ key: TextField; label: string }> = [
  { key: 'rating_hasil_kerja_awal', label: 'Rating Hasil Kerja Awal' },
  { key: 'rating_perilaku_kerja_awal', label: 'Rating Perilaku Kerja Awal' },
  { key: 'predikat_kinerja_awal', label: 'Predikat Kinerja Awal' },
  { key: 'rating_hasil_kerja', label: 'Rating Hasil Kerja' },
  { key: 'rating_perilaku_kerja', label: 'Rating Perilaku Kerja' },
  { key: 'predikat_kinerja', label: 'Predikat Kinerja' },
];

const FORMULAS: Array<{ value: PerformanceFormula; label: string }> = [
  { value: '70:30', label: '70:30 · NKP : NKO' },
  { value: '90:10', label: '90:10 · NKP : NKO' },
  { value: '50:50', label: '50:50 · NKP : NKO' },
];
const CUSTOM_CATEGORY_OPTION = '__custom_category_entry__';

interface Props {
  period: string;
  mode: 'create' | 'edit';
  record?: PerformanceRecord;
  filterOptions: PerformanceRecordFilterOptions['filter_options'];
  onClose: () => void;
  onSaved: (result: PerformanceRecordMutationResponse, mode: 'create' | 'edit') => Promise<void>;
}

interface CategoryFieldProps {
  label: string;
  value: string | null;
  options: string[];
  disabled: boolean;
  maxLength: number;
  onChange: (value: string) => void;
}

function CategoryField({
  label,
  value,
  options,
  disabled,
  maxLength,
  onChange,
}: CategoryFieldProps) {
  const [customMode, setCustomMode] = useState(false);
  const [customValue, setCustomValue] = useState(value ?? '');
  const currentValue = value ?? '';

  return (
    <div className="space-y-1.5">
      <select
        value={customMode ? CUSTOM_CATEGORY_OPTION : currentValue}
        onChange={(event) => {
          if (event.target.value === CUSTOM_CATEGORY_OPTION) {
            setCustomMode(true);
            setCustomValue('');
            onChange('');
            return;
          }
          setCustomMode(false);
          setCustomValue('');
          onChange(event.target.value);
        }}
        className="input mt-1.5 normal-case"
        disabled={disabled}
        aria-label={`${label} pilihan`}
      >
        <option value="">Pilih {label.toLocaleLowerCase('id-ID')}…</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
        {currentValue && !options.includes(currentValue) && (
          <option value={currentValue}>{currentValue} · nilai saat ini</option>
        )}
        <option value={CUSTOM_CATEGORY_OPTION}>Masukkan nilai kustom…</option>
      </select>
      {customMode && (
        <input
          value={customValue}
          onChange={(event) => {
            setCustomValue(event.target.value);
            onChange(event.target.value);
          }}
          maxLength={maxLength}
          className="input normal-case"
          placeholder={`Masukkan ${label.toLocaleLowerCase('id-ID')}`}
          disabled={disabled}
          aria-label={`${label} kustom`}
        />
      )}
    </div>
  );
}

function emptyForm(period: string): PerformanceRecordMutationRequest {
  return {
    period,
    source_mode: 'manual',
    nip: '',
    nama: '',
    unit_eselon_ii: 'Unidentified',
    unit_eselon_iii: 'Unidentified',
    unit_eselon_iv: 'Unidentified',
    eselon: 'Unidentified',
    unit_kerja_id: null,
    nhk: null,
    npk: null,
    nhk_kalibrasi: null,
    npk_kalibrasi: null,
    nkp_awal: null,
    rating_hasil_kerja_awal: null,
    rating_perilaku_kerja_awal: null,
    predikat_kinerja_awal: null,
    nilai_hukuman_disiplin: null,
    nilai_dampak_pelanggaran_disiplin: null,
    nilai_dampak_perilaku: null,
    nilai_koreksi: null,
    nko: null,
    formula_used: '90:10',
    rating_hasil_kerja: null,
    rating_perilaku_kerja: null,
    predikat_kinerja: null,
  };
}

function formFromRecord(
  period: string,
  record: PerformanceRecord,
): PerformanceRecordMutationRequest {
  return {
    ...emptyForm(period),
    source_mode: 'manual',
    nip: record.nip,
    nama: record.nama,
    unit_eselon_ii: record.unit_eselon_ii,
    unit_eselon_iii: record.unit_eselon_iii,
    unit_eselon_iv: record.unit_eselon_iv,
    eselon: record.eselon,
    unit_kerja_id: record.unit_kerja_id ?? null,
    nhk: record.nhk,
    npk: record.npk,
    nhk_kalibrasi: record.nhk_kalibrasi,
    npk_kalibrasi: record.npk_kalibrasi,
    nkp_awal: record.nkp_awal,
    rating_hasil_kerja_awal: record.rating_hasil_kerja_awal,
    rating_perilaku_kerja_awal: record.rating_perilaku_kerja_awal,
    predikat_kinerja_awal: record.predikat_kinerja_awal,
    nilai_hukuman_disiplin: record.nilai_hukuman_disiplin,
    nilai_dampak_pelanggaran_disiplin: record.nilai_dampak_pelanggaran_disiplin,
    nilai_dampak_perilaku: record.nilai_dampak_perilaku,
    nilai_koreksi: record.nilai_koreksi,
    nko: record.nko,
    formula_used: record.formula_used,
    rating_hasil_kerja: record.rating_hasil_kerja,
    rating_perilaku_kerja: record.rating_perilaku_kerja,
    predikat_kinerja: record.predikat_kinerja,
  };
}

function defaultFormula(values: PerformanceRecordMutationRequest): PerformanceFormula {
  if (values.nkp_awal === null || values.nko === null) return '90:10';
  if (['II.A', 'III.A'].includes((values.eselon ?? '').trim().toUpperCase())) {
    return values.nko < values.nkp_awal ? '50:50' : '90:10';
  }
  const adjustedNkp = values.nkp_awal
    - Math.abs(values.nilai_hukuman_disiplin ?? 0)
    - Math.abs(values.nilai_dampak_pelanggaran_disiplin ?? 0)
    + (values.nilai_koreksi ?? 0);
  return adjustedNkp > values.nko ? '70:30' : '90:10';
}

function computeScores(values: PerformanceRecordMutationRequest) {
  if (values.nkp_awal === null || values.nko === null) {
    return { nkpPerhitungan: null, nkpAkhir: null };
  }
  const [nkpWeight, nkoWeight] = values.formula_used.split(':').map(Number);
  const nkpPerhitungan =
    (values.nkp_awal * nkpWeight + values.nko * nkoWeight) / 100;
  const adjustedNkp = values.nkp_awal
    - Math.abs(values.nilai_hukuman_disiplin ?? 0)
    - Math.abs(values.nilai_dampak_pelanggaran_disiplin ?? 0)
    + (values.nilai_koreksi ?? 0);
  const nkpAkhir =
    (adjustedNkp * nkpWeight + values.nko * nkoWeight) / 100;
  return { nkpPerhitungan, nkpAkhir };
}

function scoreStatus(score: number | null): string {
  if (score === null) return 'Tidak tersedia';
  if (score >= 115) return 'Sangat Istimewa';
  if (score >= 110) return 'Istimewa';
  if (score >= 100) return 'Tinggi';
  if (score >= 90) return 'Sedang';
  return 'Rendah';
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value);
  return String(value);
}

function formatScoreValue(value: number | null): string {
  if (value === null) return '—';
  const displayed = Math.trunc((value + Number.EPSILON) * 100) / 100;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(displayed);
}

export function PerformanceRecordEditor({
  period,
  mode,
  record,
  filterOptions,
  onClose,
  onSaved,
}: Props) {
  const [sourceMode, setSourceMode] = useState<PerformanceRecordSourceMode | null>(
    mode === 'edit' ? 'manual' : null,
  );
  const [form, setForm] = useState<PerformanceRecordMutationRequest>(
    () => (record ? formFromRecord(period, record) : emptyForm(period)),
  );
  const [formulaTouched, setFormulaTouched] = useState(mode === 'edit');
  const [referenceEmployee, setReferenceEmployee] =
    useState<PerformanceReferenceEmployee | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditBusy, setAuditBusy] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditEntries, setAuditEntries] = useState<PerformanceRecordAuditEntry[]>([]);
  const [availableFilterOptions, setAvailableFilterOptions] = useState(filterOptions);
  const [categoryOptionsError, setCategoryOptionsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setAvailableFilterOptions(filterOptions);
    setCategoryOptionsError(null);
    void getPerformanceRecordFilterOptions(period)
      .then((response) => {
        if (active) setAvailableFilterOptions(response.filter_options);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setCategoryOptionsError(
            loadError instanceof Error ? loadError.message : String(loadError),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [filterOptions, period]);

  const scorePreview = useMemo(() => computeScores(form), [form]);

  const updateText = (
    key: keyof PerformanceRecordMutationRequest,
    value: string,
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateNumeric = (key: NumericField, rawValue: string) => {
    const value = rawValue === '' ? null : Number(rawValue);
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (mode === 'create' && !formulaTouched) {
        next.formula_used = defaultFormula(next);
      }
      return next;
    });
  };

  const lookupReference = async () => {
    setLookupBusy(true);
    setError(null);
    setNotice(null);
    setReferenceEmployee(null);
    try {
      const reference = await getPerformanceReferenceEmployee(period, form.nip);
      setReferenceEmployee(reference);
      setForm((current) => ({
        ...current,
        nip: reference.nip,
        nama: reference.nama,
        unit_eselon_ii: reference.unit_eselon_ii || 'Unidentified',
        unit_eselon_iii: reference.unit_eselon_iii || 'Unidentified',
        unit_eselon_iv: reference.unit_eselon_iv || 'Unidentified',
        eselon: reference.eselon || 'Unidentified',
        unit_kerja_id: reference.unit_kerja_id,
      }));
      setNotice(`Referensi ${reference.employee_source} ditemukan.`);
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : String(lookupError));
    } finally {
      setLookupBusy(false);
    }
  };

  const loadAudit = async () => {
    if (!record) return;
    setAuditOpen(true);
    setAuditBusy(true);
    setAuditError(null);
    try {
      setAuditEntries(await getPerformanceRecordAudit(period, record.nip));
    } catch (loadError) {
      setAuditError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setAuditBusy(false);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sourceMode === null) {
      setError('Pilih sumber data pegawai terlebih dahulu.');
      return;
    }
    if (sourceMode === 'reference' && referenceEmployee === null) {
      setError('Cari dan pilih pegawai dari sumber referensi terlebih dahulu.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    const payload = { ...form, source_mode: sourceMode, period };
    try {
      const result = mode === 'create'
        ? await createPerformanceRecord(payload)
        : await updatePerformanceRecord(record?.nip ?? payload.nip, payload);
      await onSaved(result, mode);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setBusy(false);
    }
  };

  const updateCategory = (key: ProfileField | TextField, value: string) => {
    setForm((current) => {
      const updated: PerformanceRecordMutationRequest = {
        ...current,
        [key]: PROFILE_FIELDS.some((field) => field.key === key)
          ? value || 'Unidentified'
          : value || null,
      };
      if (mode === 'create' && !formulaTouched && key === 'eselon') {
        updated.formula_used = defaultFormula(updated);
      }
      if (
        sourceMode === 'manual'
        && (key === 'unit_eselon_ii' || key === 'unit_eselon_iii'
          || key === 'unit_eselon_iv' || key === 'eselon')
      ) {
        updated.unit_kerja_id = null;
      }
      return updated;
    });
  };

  const title = mode === 'edit' ? 'Edit Pegawai' : 'Tambah Pegawai';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && !busy && !lookupBusy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="performance-record-editor-title"
        className="perf-modal flex max-h-[94dvh] w-full max-w-5xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 id="performance-record-editor-title" className="text-lg font-bold text-slate-100">
              {title} · {period}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Data yang disimpan menjadi snapshot untuk dataset periode ini; tidak wajib sama dengan data referensi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy || lookupBusy}
            aria-label="Tutup form pegawai"
            className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
          >
            ×
          </button>
        </header>

        {mode === 'create' && sourceMode === null ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSourceMode('reference')}
              className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-5 text-left transition hover:border-sky-400/60 hover:bg-sky-500/15"
            >
              <span className="text-sm font-bold text-sky-200">Tambah dari Reference Employee</span>
              <span className="mt-2 block text-xs leading-5 text-slate-400">
                Ambil identitas dan unit dari sumber yang terhubung ke dataset; isi data kinerja.
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('manual')}
              className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-5 text-left transition hover:border-violet-400/60 hover:bg-violet-500/15"
            >
              <span className="text-sm font-bold text-violet-200">Input Manual</span>
              <span className="mt-2 block text-xs leading-5 text-slate-400">
                Isi NIP, nama, unit, eselon, dan data kinerja secara manual.
              </span>
            </button>
          </div>
        ) : (
          <form onSubmit={(event) => void save(event)} className="min-h-0 flex-1">
            <div className="max-h-[calc(94dvh-150px)] overflow-y-auto p-4 sm:p-5">
              {mode === 'create' && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-400">
                    Mode: {sourceMode === 'reference' ? 'Reference Employee' : 'Input Manual'}
                  </p>
                  <button
                    type="button"
                    disabled={busy || lookupBusy}
                    onClick={() => {
                      setSourceMode(sourceMode === 'reference' ? 'manual' : 'reference');
                      setReferenceEmployee(null);
                      setForm(emptyForm(period));
                      setFormulaTouched(false);
                    }}
                    className="text-xs font-medium text-sky-300 hover:text-sky-200 disabled:opacity-50"
                  >
                    Ganti mode input
                  </button>
                </div>
              )}

              {mode === 'create' && sourceMode === 'reference' && (
                <div className="mb-5 rounded-xl border border-sky-500/25 bg-sky-500/5 p-4">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    NIP Reference Employee
                    <div className="mt-2 flex gap-2">
                      <input
                        value={form.nip}
                        onChange={(event) => {
                          setForm({
                            ...emptyForm(period),
                            nip: event.target.value,
                          });
                          setReferenceEmployee(null);
                          setFormulaTouched(false);
                        }}
                        maxLength={18}
                        className="input font-mono normal-case"
                        placeholder="Masukkan NIP 16 atau 18 digit"
                        disabled={busy || lookupBusy}
                      />
                      <button
                        type="button"
                        onClick={() => void lookupReference()}
                        disabled={busy || lookupBusy || form.nip.trim().length < 16}
                        className="btn-secondary shrink-0"
                      >
                        {lookupBusy ? <Spinner size="sm" label="Mencari…" /> : 'Cari'}
                      </button>
                    </div>
                  </label>
                  {referenceEmployee && (
                    <div className="mt-3 grid gap-2 text-xs text-slate-300 sm:grid-cols-2">
                      <p><span className="text-slate-500">Nama:</span> {referenceEmployee.nama}</p>
                      <p><span className="text-slate-500">Eselon:</span> {referenceEmployee.eselon || 'Unidentified'}</p>
                      <p><span className="text-slate-500">Unit II:</span> {referenceEmployee.unit_eselon_ii || 'Unidentified'}</p>
                      <p><span className="text-slate-500">Unit III:</span> {referenceEmployee.unit_eselon_iii || 'Unidentified'}</p>
                      <p><span className="text-slate-500">Unit IV:</span> {referenceEmployee.unit_eselon_iv || 'Unidentified'}</p>
                      <p><span className="text-slate-500">Sumber:</span> {referenceEmployee.employee_source}</p>
                    </div>
                  )}
                </div>
              )}

              {(mode === 'edit' || sourceMode === 'manual') && (
                <section className="mb-5">
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Identitas dan Unit
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-slate-400">
                      NIP
                      <input
                        required
                        minLength={16}
                        maxLength={18}
                        value={form.nip}
                        onChange={(event) => updateText('nip', event.target.value)}
                        className="input mt-1.5 font-mono normal-case"
                        disabled={busy}
                      />
                    </label>
                    <label className="block text-xs font-semibold text-slate-400">
                      Nama
                      <input
                        required
                        maxLength={512}
                        value={form.nama}
                        onChange={(event) => updateText('nama', event.target.value)}
                        className="input mt-1.5 normal-case"
                        disabled={busy}
                      />
                    </label>
                    {PROFILE_FIELDS.map(({ key, label }) => (
                      <label key={key} className="block text-xs font-semibold text-slate-400">
                        {label}
                        <CategoryField
                          label={label}
                          value={form[key]}
                          options={availableFilterOptions[key] ?? []}
                          onChange={(value) => updateCategory(key, value)}
                          disabled={busy}
                          maxLength={255}
                        />
                      </label>
                    ))}
                  </div>
                </section>
              )}

              <section className="mb-5">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Nilai dan Perhitungan
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {NUMERIC_FIELDS.map(({ key, label }) => (
                    <label key={key} className="block text-xs font-semibold text-slate-400">
                      {label}
                      <input
                        type="number"
                        step="any"
                        value={form[key] ?? ''}
                        onChange={(event) => updateNumeric(key, event.target.value)}
                        className="input mt-1.5 font-mono normal-case"
                        disabled={busy || (mode === 'create' && sourceMode === 'reference' && !referenceEmployee)}
                      />
                    </label>
                  ))}
                  <label className="block text-xs font-semibold text-slate-400">
                    Formula Used
                    <select
                      value={form.formula_used}
                      onChange={(event) => {
                        setFormulaTouched(true);
                        setForm((current) => ({
                          ...current,
                          formula_used: event.target.value as PerformanceFormula,
                        }));
                      }}
                      className="input mt-1.5 normal-case"
                      disabled={busy || (mode === 'create' && sourceMode === 'reference' && !referenceEmployee)}
                    >
                      {FORMULAS.map((formula) => (
                        <option key={formula.value} value={formula.value}>{formula.label}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="mt-4 grid gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-xs sm:grid-cols-2">
                  <p className="text-slate-400">
                    NKP Perhitungan:{' '}
                    <strong className="font-mono text-slate-100">{formatScoreValue(scorePreview.nkpPerhitungan)}</strong>
                  </p>
                  <p className="text-slate-400">
                    Status NKP Perhitungan:{' '}
                    <strong className="text-slate-100">
                      {scoreStatus(scorePreview.nkpPerhitungan)}
                    </strong>
                  </p>
                  <p className="text-slate-400">
                    NKP Akhir:{' '}
                    <strong className="font-mono text-sky-300">{formatScoreValue(scorePreview.nkpAkhir)}</strong>
                  </p>
                  <p className="text-slate-400">
                    Status:{' '}
                    <strong className="text-slate-100">{scoreStatus(scorePreview.nkpAkhir)}</strong>
                  </p>
                </div>
              </section>

              <section className="mb-2">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Rating dan Predikat
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {TEXT_FIELDS.map(({ key, label }) => (
                    <label key={key} className="block text-xs font-semibold text-slate-400">
                      {label}
                      <CategoryField
                        label={label}
                        value={form[key]}
                        options={availableFilterOptions[key] ?? []}
                        onChange={(value) => updateCategory(key, value)}
                        disabled={busy || (mode === 'create' && sourceMode === 'reference' && !referenceEmployee)}
                        maxLength={300}
                      />
                    </label>
                  ))}
                </div>
              </section>

              {mode === 'edit' && (
                <section className="mt-5 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={() => void loadAudit()}
                    className="text-xs font-semibold text-sky-300 hover:text-sky-200"
                  >
                    {auditOpen ? 'Perbarui riwayat perubahan' : 'Lihat riwayat perubahan'}
                  </button>
                  {auditOpen && (
                    <div className="mt-3 space-y-3">
                      {auditBusy ? (
                        <Spinner size="sm" label="Memuat riwayat…" />
                      ) : auditError ? (
                        <p role="alert" className="text-xs text-rose-300">{auditError}</p>
                      ) : auditEntries.length === 0 ? (
                        <p className="text-xs text-slate-400">Belum ada riwayat perubahan.</p>
                      ) : auditEntries.map((entry) => (
                        <article key={entry.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-xs">
                          <p className="font-semibold text-slate-200">
                            {entry.action} · {new Date(entry.changed_at).toLocaleString('id-ID')} · {entry.changed_by_name}
                          </p>
                          <ul className="mt-2 space-y-1 text-slate-400">
                            {Object.entries(entry.changes).map(([field, change]) => (
                              <li key={field}>
                                <span className="text-slate-300">{field}</span>: {formatValue(change.old)} → {formatValue(change.new)}
                              </li>
                            ))}
                          </ul>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {error && (
                <p role="alert" className="mt-4 rounded-lg border border-rose-700/50 bg-rose-900/20 p-3 text-sm text-rose-200">
                  {error}
                </p>
              )}
              {categoryOptionsError && (
                <p role="status" className="mt-4 text-xs text-amber-300">
                  Opsi kategori periode tidak dapat dimuat; nilai kustom tetap dapat dimasukkan. {categoryOptionsError}
                </p>
              )}
              {notice && (
                <p role="status" className="mt-4 text-sm text-emerald-300">{notice}</p>
              )}
            </div>

            <footer className="flex justify-end gap-3 border-t border-slate-800 p-4">
              <button type="button" onClick={onClose} disabled={busy || lookupBusy} className="btn-secondary">
                Batal
              </button>
              <button
                type="submit"
                disabled={
                  busy
                  || lookupBusy
                  || sourceMode === null
                  || (sourceMode === 'reference' && referenceEmployee === null)
                }
                className="btn-primary"
              >
                {busy
                  ? <Spinner size="sm" label="Menyimpan…" />
                  : mode === 'edit' ? 'Simpan Perubahan' : 'Tambah Pegawai'}
              </button>
            </footer>
          </form>
        )}
      </section>
    </div>
  );
}
