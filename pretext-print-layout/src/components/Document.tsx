import React, { useMemo } from 'react';
import { parseMarkdown } from '../input/parse-markdown.js';
import { mdastToBlocks } from '../input/mdast-to-blocks.js';
import { measureBlock } from '../measurement/measure.js';
import { paginate } from '../pagination/paginate.js';
import { Page } from './Page.js';
import { PAGE_PX } from '../theme/tokens.js';
import type { ContentBlock, BlockMeasurement } from '../input/content-model.js';

interface DocumentProps {
  markdown: string;
}

export function Document({ markdown }: DocumentProps) {
  const { pages } = useMemo(() => {
    // Step 1: Parse Markdown
    const mdast = parseMarkdown(markdown);

    // Step 2: Convert to content model
    const blocks = mdastToBlocks(mdast);

    // Step 3: Measure all blocks
    const measurements = new Map<string, BlockMeasurement>();
    for (const block of blocks) {
      measurements.set(block.id, measureBlock(block, PAGE_PX.contentWidth));
    }

    // Step 4: Paginate
    const result = paginate(blocks, measurements, {
      pageHeightPx: PAGE_PX.contentHeight,
      pageWidthPx: PAGE_PX.contentWidth,
      topMarginPx: 0, // margin is handled by Page component padding
    });

    return { pages: result.pages, blocks };
  }, [markdown]);

  return (
    <div className="document" style={{ background: '#f5f5f5', padding: '20px' }}>
      {pages.map((page) => (
        <Page key={page.pageNumber} page={page} />
      ))}
    </div>
  );
}
