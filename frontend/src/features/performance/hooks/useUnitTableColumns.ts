import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  DEFAULT_UNIT_COLUMN_WIDTHS,
  MAX_UNIT_COLUMN_WIDTH,
  UNIT_COLUMN_DEFINITIONS,
  UNIT_COLUMN_WIDTHS_STORAGE_KEY,
  type UnitColumnDefinition,
  type UnitColumnKey,
  type UnitColumnWidths,
} from '../utils/performanceConstants';
import {
  errorMessage,
  isUnitColumnWidths,
} from '../utils/performanceFormatters';
import {
  fitUnitColumnWidths,
  getUnitColumnBaseWidth,
} from '../utils/unitHierarchy';

export function useUnitTableColumns(isUnitLiteView: boolean) {
  const [unitColumnWidths, setUnitColumnWidths] = useState<UnitColumnWidths>(
    () => ({ ...DEFAULT_UNIT_COLUMN_WIDTHS }),
  );
  const [unitTableElement, setUnitTableElement] = useState<HTMLDivElement | null>(null);
  const [unitTableContainerWidth, setUnitTableContainerWidth] = useState(0);
  const [unitColumnWidthError, setUnitColumnWidthError] = useState<string | null>(null);
  const unitColumnWidthsRef = useRef<UnitColumnWidths>({ ...DEFAULT_UNIT_COLUMN_WIDTHS });
  const unitColumnResizeRef = useRef<{
    column: UnitColumnKey;
    startX: number;
    startWidth: number;
  } | null>(null);

  const visibleUnitColumns = UNIT_COLUMN_DEFINITIONS.filter(
    (column) => !isUnitLiteView || column.lite,
  );
  const visibleUnitColumnWidths = fitUnitColumnWidths(
    unitColumnWidths,
    visibleUnitColumns,
    unitTableContainerWidth,
  );
  const visibleUnitTableWidth = visibleUnitColumns.reduce(
    (total, column) => total + visibleUnitColumnWidths[column.key],
    0,
  );

  useEffect(() => {
    if (!unitTableElement) return;
    const updateWidth = () => setUnitTableContainerWidth(unitTableElement.clientWidth);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(unitTableElement);
    return () => observer.disconnect();
  }, [unitTableElement]);

  useEffect(() => {
    try {
      const storedWidths = window.localStorage.getItem(UNIT_COLUMN_WIDTHS_STORAGE_KEY);
      if (!storedWidths) return;
      const parsed: unknown = JSON.parse(storedWidths);
      if (!isUnitColumnWidths(parsed)) {
        throw new Error('Format lebar kolom unit tidak valid.');
      }
      const mergedWidths = { ...DEFAULT_UNIT_COLUMN_WIDTHS, ...parsed };
      unitColumnWidthsRef.current = mergedWidths;
      setUnitColumnWidths(mergedWidths);
    } catch (storageError) {
      setUnitColumnWidthError(
        `Lebar kolom unit tersimpan tidak dapat dimuat: ${errorMessage(storageError)}`,
      );
    }
  }, []);

  const persistUnitColumnWidths = (widths: UnitColumnWidths) => {
    try {
      window.localStorage.setItem(UNIT_COLUMN_WIDTHS_STORAGE_KEY, JSON.stringify(widths));
      setUnitColumnWidthError(null);
    } catch (storageError) {
      setUnitColumnWidthError(
        `Lebar kolom unit tidak dapat disimpan: ${errorMessage(storageError)}`,
      );
    }
  };

  const resetUnitColumnWidths = () => {
    const defaults = { ...DEFAULT_UNIT_COLUMN_WIDTHS };
    unitColumnWidthsRef.current = defaults;
    setUnitColumnWidths(defaults);
    persistUnitColumnWidths(defaults);
  };

  const startUnitColumnResize = (
    column: UnitColumnKey,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    unitColumnResizeRef.current = {
      column,
      startX: event.clientX,
      startWidth: visibleUnitColumnWidths[column],
    };
  };

  const moveUnitColumnResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const resize = unitColumnResizeRef.current;
    if (!resize) return;
    const desiredDisplayWidth = resize.startWidth + event.clientX - resize.startX;
    const baseWidth = getUnitColumnBaseWidth(
      resize.column,
      desiredDisplayWidth,
      unitColumnWidthsRef.current,
      visibleUnitColumns,
      unitTableContainerWidth,
    );
    const columnDefinition = UNIT_COLUMN_DEFINITIONS.find(
      (column) => column.key === resize.column,
    );
    const width = Math.min(
      MAX_UNIT_COLUMN_WIDTH,
      Math.max(columnDefinition?.minWidth ?? 80, Math.round(baseWidth)),
    );
    const nextWidths = { ...unitColumnWidthsRef.current, [resize.column]: width };
    unitColumnWidthsRef.current = nextWidths;
    setUnitColumnWidths(nextWidths);
  };

  const finishUnitColumnResize = () => {
    if (!unitColumnResizeRef.current) return;
    unitColumnResizeRef.current = null;
    persistUnitColumnWidths(unitColumnWidthsRef.current);
  };

  const handleUnitColumnResizeKeyDown = (
    column: UnitColumnKey,
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 12 : -12;
    const baseWidth = getUnitColumnBaseWidth(
      column,
      visibleUnitColumnWidths[column] + delta,
      unitColumnWidthsRef.current,
      visibleUnitColumns,
      unitTableContainerWidth,
    );
    const columnDefinition = UNIT_COLUMN_DEFINITIONS.find(
      (item) => item.key === column,
    );
    const width = Math.min(
      MAX_UNIT_COLUMN_WIDTH,
      Math.max(columnDefinition?.minWidth ?? 80, Math.round(baseWidth)),
    );
    const nextWidths = { ...unitColumnWidthsRef.current, [column]: width };
    unitColumnWidthsRef.current = nextWidths;
    setUnitColumnWidths(nextWidths);
    persistUnitColumnWidths(nextWidths);
  };

  const getResizeHandleProps = (column: UnitColumnDefinition) => ({
    label: column.label,
    minWidth: column.minWidth,
    maxWidth: Math.max(MAX_UNIT_COLUMN_WIDTH, Math.round(visibleUnitColumnWidths[column.key])),
    currentWidth: visibleUnitColumnWidths[column.key],
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => startUnitColumnResize(column.key, event),
    onPointerMove: moveUnitColumnResize,
    onPointerUp: finishUnitColumnResize,
    onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => handleUnitColumnResizeKeyDown(column.key, event),
  });

  return {
    setUnitTableElement,
    unitColumnWidthError,
    visibleUnitColumns,
    visibleUnitColumnWidths,
    visibleUnitTableWidth,
    resetUnitColumnWidths,
    getResizeHandleProps,
  };
}
