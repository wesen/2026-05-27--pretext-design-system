/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from 'vitest';
import { paginate } from '../pagination/paginate.js';
import { mdastToBlocks } from '../input/mdast-to-blocks.js';
import { parseMarkdown } from '../input/parse-markdown.js';
import { measureBlock } from '../measurement/measure.js';
import type { ContentBlock, BlockMeasurement } from '../input/content-model.js';

function measureBlocks(blocks: ContentBlock[], pageWidth: number): Map<string, BlockMeasurement> {
  const measurements = new Map<string, BlockMeasurement>();
  for (const block of blocks) {
    measurements.set(block.id, measureBlock(block, pageWidth));
  }
  return measurements;
}

describe('paginate', () => {
  const PAGE_WIDTH = 600;

  it('places blocks that fit on a single page', () => {
    const md = `# Title

This is a short paragraph.`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    const measurements = measureBlocks(blocks, PAGE_WIDTH);
    const result = paginate(blocks, measurements, {
      pageHeightPx: 800,
      pageWidthPx: PAGE_WIDTH,
      topMarginPx: 0,
    });

    expect(result.totalPageCount).toBe(1);
    expect(result.pages[0].blocks).toHaveLength(2);
  });

  it('creates multiple pages when blocks overflow', () => {
    // Generate enough content to fill multiple pages
    const sections = Array.from({ length: 20 }, (_, i) => `## Section ${i + 1}\n\nThis is the content of section ${i + 1}. It contains enough text to take up space on the page. We want to verify that the pagination engine correctly splits content across pages when it exceeds the available height. This paragraph should contribute a meaningful amount of height to force pagination.`).join('\n\n');
    const md = `# Long Document\n\n${sections}`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    const measurements = measureBlocks(blocks, PAGE_WIDTH);
    const result = paginate(blocks, measurements, {
      pageHeightPx: 600,
      pageWidthPx: PAGE_WIDTH,
      topMarginPx: 0,
    });

    expect(result.totalPageCount).toBeGreaterThan(1);
  });

  it('respects page break comments', () => {
    const md = `# Page 1

Content on page 1.

<!-- page-break -->

# Page 2

Content on page 2.`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    const measurements = measureBlocks(blocks, PAGE_WIDTH);
    const result = paginate(blocks, measurements, {
      pageHeightPx: 2000,
      pageWidthPx: PAGE_WIDTH,
      topMarginPx: 0,
    });

    // Should be at least 2 pages due to explicit page break
    expect(result.totalPageCount).toBeGreaterThanOrEqual(2);
  });

  it('prevents heading orphans', () => {
    // Fill most of the page with prose, then add a heading + paragraph
    const longProse = 'Word '.repeat(200);
    const md = `${longProse}\n\n## Orphan Heading\n\nParagraph after heading.`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    const measurements = measureBlocks(blocks, PAGE_WIDTH);

    const result = paginate(blocks, measurements, {
      pageHeightPx: 400,
      pageWidthPx: PAGE_WIDTH,
      topMarginPx: 0,
    });

    // Find the heading block
    for (const page of result.pages) {
      for (let i = 0; i < page.blocks.length; i++) {
        if (page.blocks[i].block.type === 'heading') {
          // Heading should not be the last block on a page
          if (i === page.blocks.length - 1) {
            // It's OK if there's nothing after it (end of document)
            const headingBlock = page.blocks[i].block;
            const isLastBlock = page === result.pages[result.pages.length - 1] &&
              headingBlock === blocks[blocks.length - 2]; // -2 because last is the paragraph
            expect(isLastBlock || i < page.blocks.length - 1).toBe(true);
          }
        }
      }
    }
  });

  it('assigns sequential page numbers', () => {
    const sections = Array.from({ length: 15 }, (_, i) => `## Section ${i + 1}\n\nContent here.`).join('\n\n');
    const md = `# Document\n\n${sections}`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    const measurements = measureBlocks(blocks, PAGE_WIDTH);
    const result = paginate(blocks, measurements, {
      pageHeightPx: 500,
      pageWidthPx: PAGE_WIDTH,
      topMarginPx: 0,
    });

    const pageNumbers = result.pages.map((p) => p.pageNumber);
    expect(pageNumbers).toEqual(pageNumbers.map((_, i) => i + 1));
  });
});
