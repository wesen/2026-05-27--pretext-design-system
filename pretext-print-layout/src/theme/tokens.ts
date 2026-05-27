/**
 * Design tokens for the Swiss typography system.
 * All values in px unless noted.
 */

/** Convert mm to px at 96 DPI (CSS reference pixel) */
export function mmToPx(mm: number): number {
  return Math.round(mm * 3.7795);
}

/** Convert pt to px at 96 DPI */
export function ptToPx(pt: number): number {
  return Math.round(pt * (96 / 72));
}

export const PAGE = {
  A4_WIDTH_MM: 210,
  A4_HEIGHT_MM: 297,
  MARGIN_TOP_MM: 25,
  MARGIN_BOTTOM_MM: 20,
  MARGIN_LEFT_MM: 35,
  MARGIN_RIGHT_MM: 30,
} as const;

export const PAGE_PX = {
  width: mmToPx(PAGE.A4_WIDTH_MM),
  height: mmToPx(PAGE.A4_HEIGHT_MM),
  marginTop: mmToPx(PAGE.MARGIN_TOP_MM),
  marginBottom: mmToPx(PAGE.MARGIN_BOTTOM_MM),
  marginLeft: mmToPx(PAGE.MARGIN_LEFT_MM),
  marginRight: mmToPx(PAGE.MARGIN_RIGHT_MM),
  contentWidth: mmToPx(PAGE.A4_WIDTH_MM - PAGE.MARGIN_LEFT_MM - PAGE.MARGIN_RIGHT_MM),
  contentHeight: mmToPx(PAGE.A4_HEIGHT_MM - PAGE.MARGIN_TOP_MM - PAGE.MARGIN_BOTTOM_MM),
} as const;

export const COLORS = {
  text: '#1a1a1a',
  textLight: '#555555',
  textMuted: '#999999',
  border: '#333333',
  borderLight: '#e0e0e0',
  background: '#ffffff',
  codeBackground: '#f5f5f5',
  calloutNote: '#2563eb',
  calloutWarning: '#dc2626',
  calloutSummary: '#059669',
  calloutNoteBg: '#f7f9ff',
  calloutWarningBg: '#fef7f7',
  calloutSummaryBg: '#f4faf7',
  calloutDefaultBg: '#f9f9f9',
  inlineCodeBg: '#f0f0f0',
  inlineCodeText: '#333333',
} as const;

export const HEADING_CONFIGS = {
  1: {
    fontSize: 28,
    fontWeight: 700 as const,
    lineHeight: 36,
    letterSpacing: '-0.02em',
    spacingBefore: 0,
    spacingAfter: 36,
  },
  2: {
    fontSize: 22,
    fontWeight: 700 as const,
    lineHeight: 28,
    letterSpacing: '-0.01em',
    spacingBefore: 36,
    spacingAfter: 16,
  },
  3: {
    fontSize: 17,
    fontWeight: 600 as const,
    lineHeight: 24,
    letterSpacing: '0em',
    spacingBefore: 24,
    spacingAfter: 12,
  },
  4: {
    fontSize: 14,
    fontWeight: 500 as const,
    lineHeight: 20,
    letterSpacing: '0.01em',
    spacingBefore: 18,
    spacingAfter: 8,
  },
} as const;
