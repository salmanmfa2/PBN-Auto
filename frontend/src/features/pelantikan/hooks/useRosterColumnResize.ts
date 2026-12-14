import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { getErrorMessage } from '../utils/pelantikanHelpers';
import {
  clampColumnWidth,
  computeVisibleColumnWidths,
  getBaseColumnWidth,
  getVisibleRosterColumnKeys,
  isRosterColumnWidths,
  ROSTER_COLUMN_WIDTHS,
  ROSTER_COLUMN_WIDTHS_STORAGE_KEY,
  type RosterColumnKey,
  type RosterColumnWidths,
} from '../utils/rosterColumns';

export function useRosterColumnResize() {
  const [isLiteView, setIsLiteView] = useState(false);
  const [columnWidthError, setColumnWidthError] = useState<string | null>(null);
  const [columnWidths, setColumnWidths] = useState<RosterColumnWidths>(
    () => ({ ...ROSTER_COLUMN_WIDTHS }),
  );
  const [rosterTableElement, setRosterTableElement] = useState<HTMLDivElement | null>(null);
  const [rosterTableContainerWidth, setRosterTableContainerWidth] = useState(0);
  const columnWidthsRef = useRef<RosterColumnWidths>({ ...ROSTER_COLUMN_WIDTHS });
  const columnResizeRef = useRef<{
    column: RosterColumnKey;
    startX: number;
    startWidth: number;
  } | null>(null);

  const visibleRosterColumnKeys = useMemo(
    () => getVisibleRosterColumnKeys(isLiteView),
    [isLiteView],
  );

  const visibleRosterColumnWidths = useMemo(
    () => computeVisibleColumnWidths(
      columnWidths,
      visibleRosterColumnKeys,
      rosterTableContainerWidth,
      isLiteView,
    ),
    [columnWidths, isLiteView, rosterTableContainerWidth, visibleRosterColumnKeys],
  );

  const visibleRosterTableWidth = useMemo(
    () => visibleRosterColumnKeys.reduce(
      (total, key) => total + visibleRosterColumnWidths[key],
      0,
    ),
    [visibleRosterColumnKeys, visibleRosterColumnWidths],
  );

  useEffect(() => {
    if (!rosterTableElement) return;
    const updateWidth = () => setRosterTableContainerWidth(rosterTableElement.clientWidth);
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(rosterTableElement);
    return () => observer.disconnect();
  }, [rosterTableElement]);

  useEffect(() => {
    try {
      const storedWidths = window.localStorage.getItem(ROSTER_COLUMN_WIDTHS_STORAGE_KEY);
      if (!storedWidths) return;
      const parsed: unknown = JSON.parse(storedWidths);
      if (!isRosterColumnWidths(parsed)) {
        throw new Error('Format lebar kolom tidak valid.');
      }
      columnWidthsRef.current = parsed;
      setColumnWidths(parsed);
    } catch (storageError) {
      setColumnWidthError(
        `Lebar kolom tersimpan tidak dapat dimuat: ${getErrorMessage(storageError)}`,
      );
    }
  }, []);

  const persistColumnWidths = useCallback((widths: RosterColumnWidths) => {
    try {
      window.localStorage.setItem(ROSTER_COLUMN_WIDTHS_STORAGE_KEY, JSON.stringify(widths));
      setColumnWidthError(null);
    } catch (storageError) {
      setColumnWidthError(
        `Lebar kolom tidak dapat disimpan: ${getErrorMessage(storageError)}`,
      );
    }
  }, []);

  const startColumnResize = useCallback((
    column: RosterColumnKey,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    columnResizeRef.current = {
      column,
      startX: event.clientX,
      startWidth: visibleRosterColumnWidths[column],
    };
  }, [visibleRosterColumnWidths]);

  const moveColumnResize = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const resize = columnResizeRef.current;
    if (!resize) return;
    const desiredDisplayWidth = resize.startWidth + event.clientX - resize.startX;
    const baseWidth = getBaseColumnWidth(
      resize.column,
      desiredDisplayWidth,
      columnWidthsRef.current,
      visibleRosterColumnKeys,
      rosterTableContainerWidth,
      isLiteView,
    );
    const width = clampColumnWidth(resize.column, baseWidth);
    const nextWidths = { ...columnWidthsRef.current, [resize.column]: width };
    columnWidthsRef.current = nextWidths;
    setColumnWidths(nextWidths);
  }, [isLiteView, rosterTableContainerWidth, visibleRosterColumnKeys]);

  const finishColumnResize = useCallback(() => {
    if (!columnResizeRef.current) return;
    columnResizeRef.current = null;
    persistColumnWidths(columnWidthsRef.current);
  }, [persistColumnWidths]);

  const handleColumnResizeKeyDown = useCallback((
    column: RosterColumnKey,
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 12 : -12;
    const baseWidth = getBaseColumnWidth(
      column,
      visibleRosterColumnWidths[column] + delta,
      columnWidthsRef.current,
      visibleRosterColumnKeys,
      rosterTableContainerWidth,
      isLiteView,
    );
    const width = clampColumnWidth(column, baseWidth);
    const nextWidths = { ...columnWidthsRef.current, [column]: width };
    columnWidthsRef.current = nextWidths;
    setColumnWidths(nextWidths);
    persistColumnWidths(nextWidths);
  }, [
    isLiteView,
    persistColumnWidths,
    rosterTableContainerWidth,
    visibleRosterColumnKeys,
    visibleRosterColumnWidths,
  ]);

  const resetColumnWidths = useCallback(() => {
    const defaults = { ...ROSTER_COLUMN_WIDTHS };
    columnWidthsRef.current = defaults;
    setColumnWidths(defaults);
    persistColumnWidths(defaults);
  }, [persistColumnWidths]);

  const clearColumnWidthError = useCallback(() => {
    setColumnWidthError(null);
  }, []);

  return {
    isLiteView,
    setIsLiteView,
    toggleLiteView: useCallback(() => setIsLiteView((current) => !current), []),
    columnWidthError,
    clearColumnWidthError,
    setRosterTableElement,
    visibleRosterColumnKeys,
    visibleRosterColumnWidths,
    visibleRosterTableWidth,
    startColumnResize,
    moveColumnResize,
    finishColumnResize,
    handleColumnResizeKeyDown,
    resetColumnWidths,
  };
}
