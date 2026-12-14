import { useEffect, useState } from 'react';

export interface ViewportState {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isCoarsePointer: boolean;
}

const DESKTOP_DEFAULT: ViewportState = {
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  isCoarsePointer: false,
};

function readViewportState(): ViewportState {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return DESKTOP_DEFAULT;
  }
  const mobileMq = window.matchMedia('(max-width: 767px)');
  const tabletMq = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
  const coarseMq = window.matchMedia('(pointer: coarse)');
  const isMobile = Boolean(mobileMq?.matches);
  const isTablet = !isMobile && Boolean(tabletMq?.matches);
  const isDesktop = !isMobile && !isTablet;
  const isCoarsePointer = Boolean(coarseMq?.matches);
  return { isMobile, isTablet, isDesktop, isCoarsePointer };
}

function subscribeMedia(
  query: MediaQueryList | undefined,
  listener: () => void,
): () => void {
  if (!query) return () => undefined;
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }
  if (typeof query.addListener === 'function') {
    query.addListener(listener);
    return () => query.removeListener(listener);
  }
  return () => undefined;
}

export function useViewport(): ViewportState {
  const [viewport, setViewport] = useState<ViewportState>(readViewportState);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mobileMq = window.matchMedia('(max-width: 767px)');
    const tabletMq = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const coarseMq = window.matchMedia('(pointer: coarse)');

    const update = () => {
      const next = readViewportState();
      setViewport((prev) =>
        prev.isMobile === next.isMobile &&
        prev.isTablet === next.isTablet &&
        prev.isDesktop === next.isDesktop &&
        prev.isCoarsePointer === next.isCoarsePointer
          ? prev
          : next,
      );
    };

    update();
    const unsubMobile = subscribeMedia(mobileMq, update);
    const unsubTablet = subscribeMedia(tabletMq, update);
    const unsubCoarse = subscribeMedia(coarseMq, update);

    return () => {
      unsubMobile();
      unsubTablet();
      unsubCoarse();
    };
  }, []);

  return viewport;
}
