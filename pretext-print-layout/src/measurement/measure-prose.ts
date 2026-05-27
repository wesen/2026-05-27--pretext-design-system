import { layout } from '@chenglou/pretext';
import type { ProseBlock, BlockMeasurement, InlineContent } from '../input/content-model.js';
import { extractInlineText } from '../input/content-model.js';
import { FONTS, LINE_HEIGHTS, BLOCK_PADDING } from './fonts.js';
import { getOrCreatePrepared } from './cache.js';

/**
 * Measure a prose block using Pretext's basic prepare/layout pipeline.
 * Phase 1: plain text only (no rich-inline yet).
 */
export function measureProseBlock(
  block: ProseBlock,
  pageWidth: number,
): BlockMeasurement {
  const text = extractInlineText(block.inlineContent);

  if (text.length === 0) {
    return { blockId: block.id, heightPx: 0, lineCount: 0, minHeightPx: 0 };
  }

  const contentWidth = pageWidth - BLOCK_PADDING.prose.left - BLOCK_PADDING.prose.right;
  const lineHeight = LINE_HEIGHTS.body;

  const prepared = getOrCreatePrepared(text, FONTS.body.regular);
  const { height, lineCount } = layout(prepared, contentWidth, lineHeight);

  const padTop = BLOCK_PADDING.prose.top;
  const padBottom = BLOCK_PADDING.prose.bottom;
  const totalHeight = height + padTop + padBottom;

  // Minimum: at least 2 lines before the block can be split
  const minHeightPx = 2 * lineHeight + padTop;

  return {
    blockId: block.id,
    heightPx: totalHeight,
    lineCount,
    minHeightPx,
  };
}
