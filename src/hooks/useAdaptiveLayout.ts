import { useEffect, useState } from 'react';

export interface AdaptiveLayoutState {
  isMobileLayout: boolean;
  isTablet: boolean;
  isLandscape: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

const MOBILE_MAX_WIDTH = 1024;
const TABLET_MIN_WIDTH = 640;

function readLayout(isStreamMode: boolean): AdaptiveLayoutState {
  if (typeof window === 'undefined') {
    return {
      isMobileLayout: false,
      isTablet: false,
      isLandscape: true,
      viewportWidth: 1440,
      viewportHeight: 900,
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isLandscape = width >= height;
  // OBS stream mode (?stream=1) always stays locked to the 1920x1080 broadcast layout
  const isMobileLayout = !isStreamMode && width < MOBILE_MAX_WIDTH;
  const isTablet = !isStreamMode && width >= TABLET_MIN_WIDTH && width < MOBILE_MAX_WIDTH;

  return {
    isMobileLayout,
    isTablet,
    isLandscape,
    viewportWidth: width,
    viewportHeight: height,
  };
}

/**
 * Viewport-first adaptive device layout detector.
 * Automatically switches between the dedicated mobile/tablet portrait experience (< 1024px)
 * and the existing 1920x1080 desktop broadcast experience (>= 1024px or ?stream=1).
 * Adjusts smoothly on orientation changes without losing application state.
 */
export function useAdaptiveLayout(isStreamMode: boolean): AdaptiveLayoutState {
  const [layout, setLayout] = useState<AdaptiveLayoutState>(() => readLayout(isStreamMode));

  useEffect(() => {
    const update = () => {
      const next = readLayout(isStreamMode);
      setLayout((prev) =>
        prev.isMobileLayout === next.isMobileLayout &&
        prev.isTablet === next.isTablet &&
        prev.isLandscape === next.isLandscape &&
        prev.viewportWidth === next.viewportWidth &&
        prev.viewportHeight === next.viewportHeight
          ? prev
          : next,
      );
    };

    const mql = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH - 1}px)`);
    update();
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    mql.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mql.removeEventListener?.('change', update);
    };
  }, [isStreamMode]);

  return layout;
}
