import { layout } from '@chenglou/pretext';
import type { HeadingBlock, BlockMeasurement } from '../input/content-model.js';
import { FONTS, LINE_HEIGHTS, HEADING_SPACING } from './fonts.js';
import { getOrCreatePrepared } from './cache.js';

/**
 * Measure a heading block. Headings are single-line (or multi-line if text is long).
 */
export function measureHeadingBlock(
  block: HeadingBlock,
  pageWidth: number,
): BlockMeasurement {
  const font = FONTS.heading[block.level];
  const lineHeight = LINE_HEIGHTS.heading[block.level];
  const spacing = HEADING_SPACING[block.level];

  const prepared = getOrCreatePrepared(block.text, font);
  const { height, lineCount } = layout(prepared, pageWidth, lineHeight);

  const totalHeight = spacing.before + height + spacing.after;
  const minHeightPx = spacing.before + lineHeight + spacing.after;

  return {
    blockId: block.id,
    heightPx: totalHeight,
    lineCount,
    minHeightPx,
  };
}
