import {
  DEFAULT_RECORD_COLUMN_WIDTHS,
  MAX_UNIT_COLUMN_WIDTH,
  RECORD_COLUMNS,
  RECORD_COLUMN_WIDTH_MAX,
  RECORD_COLUMN_WIDTH_MIN,
  UNIT_COLUMN_DEFINITIONS,
  type RecordColumnKey,
  type RecordColumnWidths,
  type UnitColumnKey,
  type UnitColumnWidths,
} from './performanceConstants';

export const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

export function formatLoadTime(milliseconds: number): string {
  return milliseconds < 1000
    ? `${Math.round(milliseconds)} ms`
    : `${(milliseconds / 1000).toFixed(1)} dtk`;
}

export function currentPeriod(): string {
  const now = new Date();
  return `Q${Math.floor(now.getMonth() / 3) + 1}-${now.getFullYear()}`;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function isUnitColumnWidths(value: unknown): value is UnitColumnWidths {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const widths = value as Partial<Record<UnitColumnKey, unknown>>;
  return UNIT_COLUMN_DEFINITIONS.every(({ key, minWidth }) => {
    const width = widths[key];
    return width === undefined || (
      typeof width === 'number'
      && Number.isFinite(width)
      && width >= minWidth
      && width <= MAX_UNIT_COLUMN_WIDTH
    );
  });
}

export function getRecordColumnWidthsStorageKey(userKey: string): string {
  return `pbn.performance.employee-column-widths.${encodeURIComponent(userKey)}`;
}

export function isRecordColumnWidths(value: unknown): value is Partial<RecordColumnWidths> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const widths = value as Partial<Record<RecordColumnKey, unknown>>;
  return RECORD_COLUMNS.every(({ key }) => {
    const width = widths[key];
    return width === undefined || (
      typeof width === 'number'
      && Number.isFinite(width)
      && width >= RECORD_COLUMN_WIDTH_MIN
      && width <= RECORD_COLUMN_WIDTH_MAX
    );
  });
}

export function readRecordColumnWidths(userKey: string): {
  widths: RecordColumnWidths;
  error: string | null;
} {
  try {
    const storedWidths = window.localStorage.getItem(
      getRecordColumnWidthsStorageKey(userKey),
    );
    if (!storedWidths) {
      return { widths: { ...DEFAULT_RECORD_COLUMN_WIDTHS }, error: null };
    }
    const parsed: unknown = JSON.parse(storedWidths);
    if (!isRecordColumnWidths(parsed)) {
      throw new Error('Format lebar kolom pegawai tidak valid.');
    }
    return {
      widths: { ...DEFAULT_RECORD_COLUMN_WIDTHS, ...parsed },
      error: null,
    };
  } catch (storageError) {
    return {
      widths: { ...DEFAULT_RECORD_COLUMN_WIDTHS },
      error: `Lebar kolom pegawai tersimpan tidak dapat dimuat: ${errorMessage(storageError)}`,
    };
  }
}

export function isRecordColumnKey(value: string): value is RecordColumnKey {
  return RECORD_COLUMNS.some((column) => column.key === value);
}

export function makeDashboardCacheKey(
  unitEselonII: string[],
  eselons: string[],
  period: string | undefined,
  unitEselonIII: string[],
  unitEselonIV: string[],
  unitEselon: string[],
): string {
  const sortValues = (values: string[]) =>
    [...values].sort((left, right) => left.localeCompare(right));
  return `dashboard:${period ?? 'none'}:${JSON.stringify({
    unitEselonII: sortValues(unitEselonII),
    eselons: sortValues(eselons),
    period: period ?? null,
    unitEselonIII: sortValues(unitEselonIII),
    unitEselonIV: sortValues(unitEselonIV),
    unitEselon: sortValues(unitEselon),
  })}`;
}

export function getRelatedPeriodCachePrefixes(period: string): string[] {
  const normalized = period.trim().toUpperCase();
  const match = /^Q([1-4])-(\d{4})$/.exec(normalized);
  if (!match) return [normalized];
  const quarter = Number(match[1]);
  const year = Number(match[2]);
  const previous =
    quarter === 1 ? `Q4-${year - 1}` : `Q${quarter - 1}-${year}`;
  const following =
    quarter === 4 ? `Q1-${year + 1}` : `Q${quarter + 1}-${year}`;
  return [...new Set([normalized, previous, following])];
}

export function saveExcelFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function formatNumber(value: number | null): string {
  return value === null ? '—' : numberFormatter.format(value);
}

export function formatCount(value: number | null): string {
  return value === null ? '—' : numberFormatter.format(value);
}

export function formatRecordValue(value: string | number | null): string {
  if (typeof value === 'number') return formatNumber(value);
  return value || '—';
}

export function formatUploadDate(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}
