import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  DEFAULT_RECORD_COLUMN_WIDTHS,
  RECORD_ACTION_COLUMN_WIDTH,
  RECORD_COLUMNS,
  RECORD_COLUMN_WIDTH_MAX,
  RECORD_COLUMN_WIDTH_MIN,
  RECORD_LITE_COLUMNS,
  type RecordColumnKey,
  type RecordColumnWidths,
} from '../utils/performanceConstants';
import {
  errorMessage,
  getRecordColumnWidthsStorageKey,
} from '../utils/performanceFormatters';
import { fitRecordColumnWidths } from '../utils/unitHierarchy';

interface UseRecordTableColumnsOptions {
  userCacheKey: string;
  canEditPerformance: boolean;
  isRecordsLiteView: boolean;
  savedWidths: { widths: RecordColumnWidths; error: string | null };
  setIsRecordsLiteView: (updater: (current: boolean) => boolean) => void;
}

export function useRecordTableColumns({
  userCacheKey,
  canEditPerformance,
  isRecordsLiteView,
  savedWidths,
  setIsRecordsLiteView,
}: UseRecordTableColumnsOptions) {
  const [recordColumnWidths, setRecordColumnWidths] = useState<RecordColumnWidths>(
    () => ({ ...savedWidths.widths }),
  );
  const [recordColumnWidthError, setRecordColumnWidthError] = useState<string | null>(
    () => savedWidths.error,
  );
  const [recordTableElement, setRecordTableElement] = useState<HTMLDivElement | null>(null);
  const [recordTableContainerWidth, setRecordTableContainerWidth] = useState(0);
  const recordColumnWidthsRef = useRef<RecordColumnWidths>({ ...savedWidths.widths });
  const recordColumnResizeRef = useRef<{
    column: RecordColumnKey;
    startX: number;
    startWidth: number;
  } | null>(null);
  const autoFitRecordColumnsOnLiteActivation = useRef(false);

  const visibleRecordColumns = RECORD_COLUMNS
    .filter((column) => !isRecordsLiteView || RECORD_LITE_COLUMNS.has(column.key))
    .map((column) => {
      if (!isRecordsLiteView) return column;
      if (column.key === 'nkp_perhitungan') return { ...column, label: 'Nilai Perhitungan' };
      if (column.key === 'status_nkp_perhitungan') return { ...column, label: 'Status NKP perhitungan' };
      return column;
    });

  const visibleRecordTableWidth = visibleRecordColumns.reduce(
    (total, column) => total + recordColumnWidths[column.key],
    canEditPerformance ? RECORD_ACTION_COLUMN_WIDTH : 0,
  );

  useEffect(() => {
    if (!recordTableElement) return;
    const updateWidth = () => setRecordTableContainerWidth(recordTableElement.clientWidth);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(recordTableElement);
    return () => observer.disconnect();
  }, [recordTableElement]);

  const persistRecordColumnWidths = useCallback((widths: RecordColumnWidths) => {
    try {
      window.localStorage.setItem(
        getRecordColumnWidthsStorageKey(userCacheKey),
        JSON.stringify(widths),
      );
      setRecordColumnWidthError(null);
    } catch (storageError) {
      setRecordColumnWidthError(
        `Lebar kolom pegawai tidak dapat disimpan: ${errorMessage(storageError)}`,
      );
    }
  }, [userCacheKey]);

  const syncSavedColumnWidths = useCallback((next: { widths: RecordColumnWidths; error: string | null }) => {
    setRecordColumnWidths(next.widths);
    recordColumnWidthsRef.current = { ...next.widths };
    setRecordColumnWidthError(next.error);
    autoFitRecordColumnsOnLiteActivation.current = false;
  }, []);

  const updateRecordColumnWidth = (column: RecordColumnKey, width: number) => {
    const nextWidths = { ...recordColumnWidthsRef.current, [column]: width };
    recordColumnWidthsRef.current = nextWidths;
    setRecordColumnWidths(nextWidths);
    return nextWidths;
  };

  const startRecordColumnResize = (
    column: RecordColumnKey,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    recordColumnResizeRef.current = {
      column,
      startX: event.clientX,
      startWidth: recordColumnWidths[column],
    };
  };

  const moveRecordColumnResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const resize = recordColumnResizeRef.current;
    if (!resize) return;
    const width = Math.min(
      RECORD_COLUMN_WIDTH_MAX,
      Math.max(
        RECORD_COLUMN_WIDTH_MIN,
        Math.round(resize.startWidth + event.clientX - resize.startX),
      ),
    );
    updateRecordColumnWidth(resize.column, width);
  };

  const finishRecordColumnResize = () => {
    if (!recordColumnResizeRef.current) return;
    recordColumnResizeRef.current = null;
    persistRecordColumnWidths(recordColumnWidthsRef.current);
  };

  const handleRecordColumnResizeKeyDown = (
    column: RecordColumnKey,
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 12 : -12;
    const width = Math.min(
      RECORD_COLUMN_WIDTH_MAX,
      Math.max(RECORD_COLUMN_WIDTH_MIN, recordColumnWidths[column] + delta),
    );
    const nextWidths = updateRecordColumnWidth(column, width);
    persistRecordColumnWidths(nextWidths);
  };

  useEffect(() => {
    if (!isRecordsLiteView) {
      autoFitRecordColumnsOnLiteActivation.current = false;
      return;
    }
    if (!autoFitRecordColumnsOnLiteActivation.current || recordTableContainerWidth <= 0) return;
    const liteColumns = RECORD_COLUMNS.filter((column) => RECORD_LITE_COLUMNS.has(column.key));
    const fittedWidths = fitRecordColumnWidths(
      recordColumnWidthsRef.current,
      liteColumns,
      Math.max(
        0,
        recordTableContainerWidth - (canEditPerformance ? RECORD_ACTION_COLUMN_WIDTH : 0),
      ),
    );
    autoFitRecordColumnsOnLiteActivation.current = false;
    recordColumnWidthsRef.current = fittedWidths;
    setRecordColumnWidths(fittedWidths);
    persistRecordColumnWidths(fittedWidths);
  }, [canEditPerformance, isRecordsLiteView, persistRecordColumnWidths, recordTableContainerWidth]);

  const toggleRecordsLiteView = () => {
    setIsRecordsLiteView((current) => {
      autoFitRecordColumnsOnLiteActivation.current = !current;
      return !current;
    });
  };

  const resetRecordColumnWidths = () => {
    const defaults = { ...DEFAULT_RECORD_COLUMN_WIDTHS };
    recordColumnWidthsRef.current = defaults;
    setRecordColumnWidths(defaults);
    persistRecordColumnWidths(defaults);
  };

  const getResizeHandleProps = (column: { key: RecordColumnKey; label: string }) => ({
    label: column.label,
    minWidth: RECORD_COLUMN_WIDTH_MIN,
    maxWidth: RECORD_COLUMN_WIDTH_MAX,
    currentWidth: recordColumnWidths[column.key],
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => startRecordColumnResize(column.key, event),
    onPointerMove: moveRecordColumnResize,
    onPointerUp: finishRecordColumnResize,
    onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => handleRecordColumnResizeKeyDown(column.key, event),
  });

  return {
    recordColumnWidths,
    recordColumnWidthError,
    visibleRecordColumns,
    visibleRecordTableWidth,
    setRecordTableElement,
    syncSavedColumnWidths,
    toggleRecordsLiteView,
    resetRecordColumnWidths,
    getResizeHandleProps,
  };
}
