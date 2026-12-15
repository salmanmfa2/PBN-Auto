import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';

interface ColumnResizeHandleProps {
  label: string;
  minWidth: number;
  maxWidth: number;
  currentWidth: number;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
}

export function ColumnResizeHandle({
  label,
  minWidth,
  maxWidth,
  currentWidth,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onKeyDown,
}: ColumnResizeHandleProps) {
  return (
    <div
      role="separator"
      aria-label={`Ubah lebar kolom ${label}`}
      aria-orientation="vertical"
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={Math.round(currentWidth)}
      tabIndex={0}
      title={`Tarik untuk mengubah lebar kolom ${label}; gunakan tombol panah kiri/kanan.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onLostPointerCapture={onPointerUp}
      onKeyDown={onKeyDown}
      className="absolute right-0 top-0 z-10 h-full w-2 touch-none cursor-col-resize border-r-2 border-transparent hover:border-sky-400 focus-visible:border-sky-400 focus-visible:outline-none"
    />
  );
}
