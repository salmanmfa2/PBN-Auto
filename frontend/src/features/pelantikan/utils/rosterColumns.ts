export const ROSTER_COLUMN_WIDTHS = {
  select: 72,
  number: 72,
  source: 140,
  sourceName: 200,
  sourcePosition: 190,
  proposedPosition: 190,
  nip: 130,
  name: 190,
  databasePosition: 220,
  unit: 220,
  city: 110,
  matching: 180,
  modality: 176,
} as const;

export type RosterColumnKey = keyof typeof ROSTER_COLUMN_WIDTHS;
export type RosterColumnWidths = Record<RosterColumnKey, number>;

export const ROSTER_COLUMN_KEYS = Object.keys(ROSTER_COLUMN_WIDTHS) as RosterColumnKey[];

export const ROSTER_COLUMN_MIN_WIDTHS: RosterColumnWidths = {
  select: 56,
  number: 56,
  source: 80,
  sourceName: 90,
  sourcePosition: 100,
  proposedPosition: 100,
  nip: 120,
  name: 90,
  databasePosition: 100,
  unit: 100,
  city: 64,
  matching: 176,
  modality: 176,
};

export const LITE_ROSTER_COLUMNS = new Set<RosterColumnKey>([
  'select',
  'number',
  'sourceName',
  'sourcePosition',
  'proposedPosition',
  'city',
  'matching',
  'modality',
]);

export const LITE_COLUMN_EXPANSION_WEIGHTS: Partial<Record<RosterColumnKey, number>> = {
  sourceName: 0.2,
  sourcePosition: 0.4,
  proposedPosition: 0.4,
};

export const ROSTER_COLUMN_WIDTHS_STORAGE_KEY = 'pbn.pelantikan.roster-column-widths';
export const MAX_ROSTER_COLUMN_WIDTH = 640;

export function isRosterColumnWidths(value: unknown): value is RosterColumnWidths {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const widths = value as Partial<Record<RosterColumnKey, unknown>>;
  return ROSTER_COLUMN_KEYS.every((key) => {
    const width = widths[key];
    return typeof width === 'number'
      && Number.isFinite(width)
      && width >= ROSTER_COLUMN_MIN_WIDTHS[key]
      && width <= MAX_ROSTER_COLUMN_WIDTH;
  });
}

export function getVisibleRosterColumnKeys(isLiteView: boolean): RosterColumnKey[] {
  return ROSTER_COLUMN_KEYS.filter((key) => !isLiteView || LITE_ROSTER_COLUMNS.has(key));
}

export function computeVisibleColumnWidths(
  columnWidths: RosterColumnWidths,
  visibleColumns: RosterColumnKey[],
  containerWidth: number,
  isLiteView: boolean,
): RosterColumnWidths {
  const widths = { ...columnWidths };
  if (!isLiteView || containerWidth <= 0) return widths;

  const baseWidth = visibleColumns.reduce(
    (total, key) => total + columnWidths[key],
    0,
  );
  const extraWidth = Math.max(0, containerWidth - baseWidth);
  const nameExtra = extraWidth * 0.2;
  const currentPosExtra = extraWidth * 0.4;
  widths.sourceName += nameExtra;
  widths.sourcePosition += currentPosExtra;
  widths.proposedPosition += extraWidth - nameExtra - currentPosExtra;
  return widths;
}

export function getBaseColumnWidth(
  column: RosterColumnKey,
  desiredDisplayWidth: number,
  widths: RosterColumnWidths,
  visibleColumns: RosterColumnKey[],
  containerWidth: number,
  isLiteView: boolean,
): number {
  const expansionWeight = isLiteView ? LITE_COLUMN_EXPANSION_WEIGHTS[column] : undefined;
  const baseTableWidth = visibleColumns.reduce((total, key) => total + widths[key], 0);
  const extraWidth = containerWidth - baseTableWidth;
  if (!expansionWeight || extraWidth <= 0) return desiredDisplayWidth;

  const otherColumnsWidth = baseTableWidth - widths[column];
  const widthAtFullTableBoundary = containerWidth - otherColumnsWidth;
  if (desiredDisplayWidth >= widthAtFullTableBoundary) return desiredDisplayWidth;

  return (
    desiredDisplayWidth - expansionWeight * widthAtFullTableBoundary
  ) / (1 - expansionWeight);
}

export function clampColumnWidth(column: RosterColumnKey, rawWidth: number): number {
  return Math.min(
    MAX_ROSTER_COLUMN_WIDTH,
    Math.max(ROSTER_COLUMN_MIN_WIDTHS[column], Math.round(rawWidth)),
  );
}
