import type {
  PerformanceDashboardResponse,
  PerformanceUnitMetrics,
} from '../api/performanceTypes';
import {
  RECORD_COLUMN_WIDTH_MAX,
  RECORD_COLUMN_WIDTH_MIN,
  UNIT_COLUMN_DEFINITIONS,
  type RecordColumnKey,
  type RecordColumnWidths,
  type UnitColumnDefinition,
  type UnitColumnKey,
  type UnitColumnWidths,
  type UnitSortKey,
  type UnitSortState,
} from './performanceConstants';

export function isSortableUnitColumn(
  column: UnitColumnDefinition,
): column is UnitColumnDefinition & {
  key: UnitSortKey;
  sortValue: (metrics: PerformanceUnitMetrics) => number | null;
} {
  return column.sortValue !== undefined;
}

export function unitSortValue(
  metrics: PerformanceUnitMetrics,
  key: UnitSortKey,
): number | null {
  if (key === 'npkMaximal') return metrics.npk_maksimal_count;
  if (key === 'npkMaximalPercentage') return metrics.npk_maksimal_percentage;
  const column = UNIT_COLUMN_DEFINITIONS.find((item) => item.key === key);
  return column?.sortValue?.(metrics) ?? null;
}

export function sortUnitMetrics<T extends PerformanceUnitMetrics>(
  metrics: T[],
  sort: UnitSortState,
): T[] {
  const direction = sort?.direction === 'desc' ? -1 : 1;
  return [...metrics].sort((left, right) => {
    const leftValue = sort
      ? unitSortValue(left, sort.key)
      : left.unit_kerja_id;
    const rightValue = sort
      ? unitSortValue(right, sort.key)
      : right.unit_kerja_id;
    if (leftValue === null && rightValue !== null) return 1;
    if (leftValue !== null && rightValue === null) return -1;
    if (leftValue !== null && rightValue !== null && leftValue !== rightValue) {
      return (leftValue - rightValue) * direction;
    }

    const leftId = left.unit_kerja_id;
    const rightId = right.unit_kerja_id;
    if (leftId === null && rightId !== null) return 1;
    if (leftId !== null && rightId === null) return -1;
    if (leftId !== null && rightId !== null && leftId !== rightId) {
      return leftId - rightId;
    }
    return left.label.localeCompare(right.label, 'id', { sensitivity: 'base' });
  });
}

export function sortUnitHierarchy(
  units: PerformanceDashboardResponse['units'],
  sort: UnitSortState,
): PerformanceDashboardResponse['units'] {
  return sortUnitMetrics(units, sort).map((unit) => ({
    ...unit,
    children: sortUnitMetrics(unit.children, sort).map((child) => ({
      ...child,
      children: sortUnitMetrics(child.children, sort),
    })),
  }));
}

export function filterUnitHierarchyBySearch(
  units: PerformanceDashboardResponse['units'],
  search: string,
): {
  units: PerformanceDashboardResponse['units'];
  expandedKeys: Set<string>;
} {
  const query = search.trim().toLocaleLowerCase('id');
  const expandedKeys = new Set<string>();
  if (!query) return { units, expandedKeys };

  const matches = (label: string) => label.toLocaleLowerCase('id').includes(query);
  const filteredUnits: PerformanceDashboardResponse['units'] = [];
  for (const unit of units) {
    const unitMatches = matches(unit.label);
    const filteredChildren: typeof unit.children = [];
    for (const child of unit.children) {
      const childMatches = matches(child.label);
      const matchingGrandchildren = child.children.filter((grandchild) => (
        matches(grandchild.label)
      ));
      if (matchingGrandchildren.length) {
        filteredChildren.push({ ...child, children: matchingGrandchildren });
        expandedKeys.add(JSON.stringify([unit.label, child.label]));
      } else if (childMatches) {
        filteredChildren.push(child);
      }
    }
    if (filteredChildren.length) {
      filteredUnits.push({ ...unit, children: filteredChildren });
      expandedKeys.add(JSON.stringify([unit.label]));
    } else if (unitMatches) {
      filteredUnits.push(unit);
    }
  }
  return { units: filteredUnits, expandedKeys };
}

export function fitRecordColumnWidths(
  widths: RecordColumnWidths,
  visibleColumns: Array<{ key: RecordColumnKey }>,
  containerWidth: number,
): RecordColumnWidths {
  const fittedWidths = { ...widths };
  if (visibleColumns.length === 0 || containerWidth <= 0) return fittedWidths;

  const minimumTableWidth = visibleColumns.length * RECORD_COLUMN_WIDTH_MIN;
  const targetWidth = Math.max(Math.round(containerWidth), minimumTableWidth);
  let difference = targetWidth - visibleColumns.reduce(
    (total, column) => total + fittedWidths[column.key],
    0,
  );
  while (Math.abs(difference) >= 1) {
    const adjustableColumns = visibleColumns.filter(({ key }) => (
      difference > 0
        ? fittedWidths[key] < RECORD_COLUMN_WIDTH_MAX
        : fittedWidths[key] > RECORD_COLUMN_WIDTH_MIN
    ));
    if (adjustableColumns.length === 0) break;
    const adjustment = difference / adjustableColumns.length;
    let appliedAdjustment = 0;
    for (const { key } of adjustableColumns) {
      const currentWidth = fittedWidths[key];
      const nextWidth = Math.min(
        RECORD_COLUMN_WIDTH_MAX,
        Math.max(RECORD_COLUMN_WIDTH_MIN, currentWidth + adjustment),
      );
      appliedAdjustment += nextWidth - currentWidth;
      fittedWidths[key] = nextWidth;
    }
    if (Math.abs(appliedAdjustment) < 1) break;
    difference -= appliedAdjustment;
  }
  for (const column of visibleColumns) {
    fittedWidths[column.key] = Math.round(fittedWidths[column.key]);
  }
  return fittedWidths;
}

export function getUnitColumnBaseWidth(
  column: UnitColumnKey,
  desiredDisplayWidth: number,
  widths: UnitColumnWidths,
  visibleColumns: UnitColumnDefinition[],
  containerWidth: number,
): number {
  const columnDefinition = visibleColumns.find((item) => item.key === column);
  if (!columnDefinition?.expansionWeight) return desiredDisplayWidth;
  const baseTableWidth = visibleColumns.reduce(
    (total, item) => total + widths[item.key],
    0,
  );
  const extraWidth = containerWidth - baseTableWidth;
  const totalExpansionWeight = visibleColumns.reduce(
    (total, item) => total + (item.expansionWeight ?? 0),
    0,
  );
  if (extraWidth <= 0 || totalExpansionWeight <= 0) return desiredDisplayWidth;
  const expansionShare = columnDefinition.expansionWeight / totalExpansionWeight;
  const widthAtFullTableBoundary = containerWidth - (baseTableWidth - widths[column]);
  if (desiredDisplayWidth >= widthAtFullTableBoundary) return desiredDisplayWidth;
  return (
    desiredDisplayWidth - expansionShare * widthAtFullTableBoundary
  ) / (1 - expansionShare);
}

export function fitUnitColumnWidths(
  widths: UnitColumnWidths,
  visibleColumns: UnitColumnDefinition[],
  containerWidth: number,
): UnitColumnWidths {
  const fittedWidths = { ...widths };
  const baseTableWidth = visibleColumns.reduce(
    (total, column) => total + widths[column.key],
    0,
  );
  const extraWidth = Math.max(0, containerWidth - baseTableWidth);
  const totalExpansionWeight = visibleColumns.reduce(
    (total, column) => total + (column.expansionWeight ?? 0),
    0,
  );
  if (extraWidth === 0 || totalExpansionWeight === 0) return fittedWidths;
  for (const column of visibleColumns) {
    if (!column.expansionWeight) continue;
    fittedWidths[column.key] += extraWidth * column.expansionWeight / totalExpansionWeight;
  }
  return fittedWidths;
}
