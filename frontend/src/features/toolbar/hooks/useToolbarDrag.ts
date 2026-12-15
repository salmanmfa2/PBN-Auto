import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

/**
 * Handles dragging, edge-snapping, keyboard nudging, and viewport clamping for the floating toolbar.
 */
export function useToolbarDrag() {
  const [isDragging, setIsDragging] = useState(false);
  const toolbarRef = useRef<HTMLElement>(null);
  const dragOrigin = useRef<{ pointerX: number; pointerY: number; left: number; top: number } | null>(null);
  const [toolbarPosition, setToolbarPosition] = useState<{ left: number | null; top: number }>({
    left: null,
    top: 12,
  });

  const clampPosition = (left: number, top: number) => {
    const toolbar = toolbarRef.current;
    if (!toolbar) return { left, top };
    return {
      left: Math.max(8, Math.min(window.innerWidth - toolbar.offsetWidth - 8, left)),
      top: Math.max(8, Math.min(window.innerHeight - toolbar.offsetHeight - 8, top)),
    };
  };

  const snapToNearestEdge = (left: number, top: number) => {
    const toolbar = toolbarRef.current;
    if (!toolbar) return { left, top };
    const position = clampPosition(left, top);
    const right = window.innerWidth - toolbar.offsetWidth - 8;
    const bottom = window.innerHeight - toolbar.offsetHeight - 8;
    const candidates = [
      { distance: position.left - 8, left: 8, top: position.top },
      { distance: right - position.left, left: right, top: position.top },
      { distance: position.top - 8, left: position.left, top: 8 },
      { distance: bottom - position.top, left: position.left, top: bottom },
    ];
    const nearest = candidates.reduce((closest, candidate) =>
      candidate.distance < closest.distance ? candidate : closest);
    return clampPosition(nearest.left, nearest.top);
  };

  const handleDragStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const bounds = toolbarRef.current?.getBoundingClientRect();
    if (!bounds) return;
    dragOrigin.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      left: bounds.left,
      top: bounds.top,
    };
    setIsDragging(true);
  };

  const handleDragMove = (event: PointerEvent<HTMLDivElement>) => {
    const origin = dragOrigin.current;
    if (!origin) return;
    setToolbarPosition(clampPosition(
      origin.left + event.clientX - origin.pointerX,
      origin.top + event.clientY - origin.pointerY,
    ));
  };

  const handleDragEnd = (event: PointerEvent<HTMLDivElement>) => {
    const origin = dragOrigin.current;
    if (origin) {
      const bounds = toolbarRef.current?.getBoundingClientRect();
      const position = event.type === 'pointerup'
        ? clampPosition(
          origin.left + event.clientX - origin.pointerX,
          origin.top + event.clientY - origin.pointerY,
        )
        : bounds ? clampPosition(bounds.left, bounds.top) : null;
      if (position) setToolbarPosition(snapToNearestEdge(position.left, position.top));
    }
    dragOrigin.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  const handlePositionKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const movement = event.shiftKey ? 40 : 16;
    const offsets: Record<string, { x: number; y: number }> = {
      ArrowLeft: { x: -movement, y: 0 },
      ArrowRight: { x: movement, y: 0 },
      ArrowUp: { x: 0, y: -movement },
      ArrowDown: { x: 0, y: movement },
    };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    const bounds = toolbarRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setToolbarPosition(clampPosition(bounds.left + offset.x, bounds.top + offset.y));
  };

  useEffect(() => {
    const keepToolbarInView = () => {
      const bounds = toolbarRef.current?.getBoundingClientRect();
      if (bounds && toolbarPosition.left !== null) {
        setToolbarPosition(snapToNearestEdge(bounds.left, bounds.top));
      }
    };
    window.addEventListener('resize', keepToolbarInView);
    return () => window.removeEventListener('resize', keepToolbarInView);
  }, [toolbarPosition.left]);

  return {
    toolbarRef,
    isDragging,
    toolbarPosition,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handlePositionKeyDown,
  };
}
