import type { ContentBlock, BlockMeasurement } from '../input/content-model.js';
import { measureProseBlock } from './measure-prose.js';
import { measureHeadingBlock } from './measure-heading.js';

/**
 * Measure a content block. Dispatches to the appropriate measurement function
 * based on block type.
 *
 * Phase 1: only headings and prose blocks are measured precisely.
 * All other block types get estimated heights.
 */
export function measureBlock(
  block: ContentBlock,
  pageWidth: number,
): BlockMeasurement {
  switch (block.type) {
    case 'heading':
      return measureHeadingBlock(block, pageWidth);
    case 'prose':
      return measureProseBlock(block, pageWidth);
    case 'code':
      return estimateCodeBlock(block, pageWidth);
    case 'table':
      return estimateTableBlock(block, pageWidth);
    case 'callout':
      return estimateCalloutBlock(block, pageWidth);
    case 'list':
      return estimateListBlock(block, pageWidth);
    case 'image':
      return estimateImageBlock(block);
    case 'horizontal-rule':
      return estimateHorizontalRule(block);
    case 'page-break':
      return { blockId: block.id, heightPx: 0, lineCount: 0, minHeightPx: 0 };
  }
}

/** Phase 1 estimate: code blocks use monospace line-height approximation */
function estimateCodeBlock(
  block: { id: string; text: string },
  pageWidth: number,
): BlockMeasurement {
  const lineCount = block.text.split('\n').length;
  const lineHeight = 14; // code line height
  const padding = 24; // top + bottom
  const heightPx = lineCount * lineHeight + padding;
  return {
    blockId: block.id,
    heightPx,
    lineCount,
    minHeightPx: 3 * lineHeight + 12,
  };
}

/** Phase 1 estimate: tables use row count approximation */
function estimateTableBlock(
  block: { id: string; rows: unknown[] },
  _pageWidth: number,
): BlockMeasurement {
  const rowCount = block.rows.length;
  const lineHeight = 14;
  const headerHeight = 24;
  const heightPx = headerHeight + rowCount * lineHeight;
  return {
    blockId: block.id,
    heightPx,
    lineCount: rowCount,
    minHeightPx: headerHeight + 2 * lineHeight,
  };
}

/** Phase 1 estimate: callout blocks measure their children recursively */
function estimateCalloutBlock(
  block: { id: string; children: ContentBlock[] },
  pageWidth: number,
): BlockMeasurement {
  let totalHeight = 24; // padding top + bottom
  for (const child of block.children) {
    const childMeasure = measureBlock(child, pageWidth - 36); // minus callout padding
    totalHeight += childMeasure.heightPx;
  }
  return {
    blockId: block.id,
    heightPx: totalHeight,
    lineCount: 0,
    minHeightPx: 24,
  };
}

/** Phase 1 estimate: list blocks measure their items */
function estimateListBlock(
  block: { id: string; items: { content: unknown[]; children: ContentBlock[] }[] },
  pageWidth: number,
): BlockMeasurement {
  const lineHeight = 16; // body line height
  let totalHeight = 0;
  for (const item of block.items) {
    totalHeight += lineHeight;
    for (const child of item.children) {
      const childMeasure = measureBlock(child, pageWidth - 24);
      totalHeight += childMeasure.heightPx;
    }
  }
  return {
    blockId: block.id,
    heightPx: totalHeight,
    lineCount: block.items.length,
    minHeightPx: 2 * lineHeight,
  };
}

/** Phase 1 estimate: image blocks have a default height */
function estimateImageBlock(block: { id: string }): BlockMeasurement {
  return {
    blockId: block.id,
    heightPx: 200,
    lineCount: 0,
    minHeightPx: 100,
  };
}

/** Horizontal rules are simple fixed-height elements */
function estimateHorizontalRule(block: { id: string }): BlockMeasurement {
  return {
    blockId: block.id,
    heightPx: 12,
    lineCount: 0,
    minHeightPx: 12,
  };
}
