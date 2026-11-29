import { useWindowDimensions } from 'react-native';

export type LayoutMode = 'phone' | 'tablet' | 'desktop';

export const BREAKPOINTS = {
  tablet: 640,
  desktop: 1024,
  sidebarWidth: 240,
  contentMax: 1160,
  formMax: 440,
} as const;

/**
 * Width-only layout decisions. The same rules apply on native and web so one
 * component tree serves phones, tablets and desktop browsers.
 */
export function useBreakpoint() {
  const { width } = useWindowDimensions();
  const mode: LayoutMode =
    width >= BREAKPOINTS.desktop
      ? 'desktop'
      : width >= BREAKPOINTS.tablet
        ? 'tablet'
        : 'phone';

  return {
    width,
    mode,
    isPhone: mode === 'phone',
    isTablet: mode === 'tablet',
    isDesktop: mode === 'desktop',
    twoColumn: mode !== 'phone',
    sidebarWidth: BREAKPOINTS.sidebarWidth,
    contentMax: BREAKPOINTS.contentMax,
    formMax: BREAKPOINTS.formMax,
  };
}
