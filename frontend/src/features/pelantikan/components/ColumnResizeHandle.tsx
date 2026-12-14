import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import {
  MAX_ROSTER_COLUMN_WIDTH,
  ROSTER_COLUMN_MIN_WIDTHS,
  type RosterColumnKey,
} from '../utils/rosterColumns';

interface ColumnResizeHandleProps {
  column: RosterColumnKey;
  label: string;
  currentWidth: number;
  onStartResize: (column: RosterColumnKey, event: ReactPointerEvent<HTMLDivElement>) => void;
  onMoveResize: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onFinishResize: () => void;
  onKeyDownResize: (column: RosterColumnKey, event: ReactKeyboardEvent<HTMLDivElement>) => void;
}

export function ColumnResizeHandle({
  column,
  label,
  currentWidth,
  onStartResize,
  onMoveResize,
  onFinishResize,
  onKeyDownResize,
}: ColumnResizeHandleProps) {
  return (
    <div
      role="separator"
      aria-label={`Ubah lebar kolom ${label}`}
      aria-orientation="vertical"
      aria-valuemin={ROSTER_COLUMN_MIN_WIDTHS[column]}
      aria-valuemax={Math.max(MAX_ROSTER_COLUMN_WIDTH, Math.round(currentWidth))}
      aria-valuenow={Math.round(currentWidth)}
      tabIndex={0}
      title={`Tarik untuk mengubah lebar kolom ${label}; gunakan tombol panah kiri/kanan.`}
      onPointerDown={(event) => onStartResize(column, event)}
      onPointerMove={onMoveResize}
      onPointerUp={onFinishResize}
      onPointerCancel={onFinishResize}
      onLostPointerCapture={onFinishResize}
      onKeyDown={(event) => onKeyDownResize(column, event)}
      className="absolute right-0 top-0 z-10 h-full w-2 touch-none cursor-col-resize border-r-2 border-transparent hover:border-brand-400 focus-visible:border-brand-400 focus-visible:outline-none"
    />
  );
}
