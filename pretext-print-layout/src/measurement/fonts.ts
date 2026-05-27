/**
 * Font constants for the Swiss typography system.
 * These canvas-format strings MUST match the CSS @font-face declarations exactly.
 */

export const FONTS = {
  body: {
    regular: '10.5px Newsreader, Georgia, serif',
    bold: 'bold 10.5px Newsreader, Georgia, serif',
    italic: 'italic 10.5px Newsreader, Georgia, serif',
    boldItalic: 'bold italic 10.5px Newsreader, Georgia, serif',
  },
  heading: {
    1: 'bold 28px Inter, "Helvetica Neue", sans-serif',
    2: 'bold 22px Inter, "Helvetica Neue", sans-serif',
    3: '600 17px Inter, "Helvetica Neue", sans-serif',
    4: '500 14px Inter, "Helvetica Neue", sans-serif',
  },
  code: {
    regular: '9px "JetBrains Mono", Menlo, monospace',
    bold: 'bold 9px "JetBrains Mono", Menlo, monospace',
  },
  table: {
    regular: '9.5px Newsreader, Georgia, serif',
    bold: 'bold 9.5px Newsreader, Georgia, serif',
  },
  caption: {
    regular: '8px Inter, "Helvetica Neue", sans-serif',
    italic: 'italic 8px Inter, "Helvetica Neue", sans-serif',
  },
} as const;

/** Line height in px for each block type */
export const LINE_HEIGHTS = {
  heading: { 1: 36, 2: 28, 3: 24, 4: 20 },
  body: 16,
  code: 14,
  table: 14,
} as const;

/** Spacing before/after headings in px */
export const HEADING_SPACING = {
  1: { before: 0, after: 24 },
  2: { before: 36, after: 16 },
  3: { before: 24, after: 12 },
  4: { before: 18, after: 8 },
} as const;

/** Padding in px for block types */
export const BLOCK_PADDING = {
  prose: { top: 0, bottom: 12, left: 0, right: 0 },
  code: { top: 12, bottom: 12, left: 18, right: 18 },
  table: { top: 0, bottom: 12, left: 0, right: 0 },
  callout: { top: 12, bottom: 12, left: 18, right: 18 },
} as const;
