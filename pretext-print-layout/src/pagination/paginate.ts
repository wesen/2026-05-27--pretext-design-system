import type { ContentBlock, BlockMeasurement, Page, PositionedBlock } from '../input/content-model.js';

export interface PaginationConfig {
  pageHeightPx: number;
  pageWidthPx: number;
  topMarginPx: number;
}

export interface PaginationResult {
  pages: Page[];
  totalPageCount: number;
}

/**
 * Single-pass greedy pagination.
 * Phase 1: no block splitting — blocks that don't fit move to the next page.
 */
export function paginate(
  blocks: ContentBlock[],
  measurements: Map<string, BlockMeasurement>,
  config: PaginationConfig,
): PaginationResult {
  const pages: Page[] = [];
  let currentPage = createPage(1, config.pageHeightPx);
  let cursorY = config.topMarginPx;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const measurement = measurements.get(block.id);

    if (!measurement) continue;

    // ── Explicit page break ──
    if (block.type === 'page-break') {
      pages.push(currentPage);
      currentPage = createPage(pages.length + 1, config.pageHeightPx);
      cursorY = 0;
      continue;
    }

    // ── Horizontal rule: small, always fits ──
    if (block.type === 'horizontal-rule') {
      if (cursorY + measurement.heightPx > config.pageHeightPx) {
        pages.push(currentPage);
        currentPage = createPage(pages.length + 1, config.pageHeightPx);
        cursorY = 0;
      }
      currentPage.blocks.push(makePositioned(block, cursorY, measurement.heightPx));
      cursorY += measurement.heightPx;
      continue;
    }

    // ── Orphan check: heading must not be last on page ──
    if (block.type === 'heading') {
      const nextBlock = blocks[i + 1];
      if (nextBlock) {
        const nextMeasurement = measurements.get(nextBlock.id);
        const combinedHeight = measurement.heightPx + (nextMeasurement?.minHeightPx ?? 0);

        if (cursorY + combinedHeight > config.pageHeightPx) {
          // Move heading to next page
          pages.push(currentPage);
          currentPage = createPage(pages.length + 1, config.pageHeightPx);
          cursorY = 0;
        }
      }
    }

    // ── Try to place block on current page ──
    const remainingHeight = config.pageHeightPx - cursorY;

    if (measurement.heightPx <= remainingHeight) {
      // Block fits entirely
      currentPage.blocks.push(makePositioned(block, cursorY, measurement.heightPx));
      cursorY += measurement.heightPx;
      continue;
    }

    // ── Block doesn't fit — move to next page (Phase 1: no splitting) ──
    pages.push(currentPage);
    currentPage = createPage(pages.length + 1, config.pageHeightPx);
    cursorY = 0;

    currentPage.blocks.push(makePositioned(block, 0, measurement.heightPx));
    cursorY += measurement.heightPx;
  }

  // Don't forget the last page
  if (currentPage.blocks.length > 0) {
    pages.push(currentPage);
  }

  return { pages, totalPageCount: pages.length };
}

function createPage(pageNumber: number, heightPx: number): Page {
  return { pageNumber, blocks: [], remainingHeightPx: heightPx };
}

function makePositioned(
  block: ContentBlock,
  yOffset: number,
  heightPx: number,
): PositionedBlock {
  return {
    block,
    yOffset,
    heightPx,
    isSplit: false,
    splitIndex: 0,
    splitTotal: 1,
  };
}
