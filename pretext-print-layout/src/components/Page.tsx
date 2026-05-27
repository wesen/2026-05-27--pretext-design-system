import React from 'react';
import type { Page as PageType, PositionedBlock, ContentBlock } from '../input/content-model.js';
import { BlockRenderer } from './BlockRenderer.js';
import { PAGE_PX, COLORS } from '../theme/tokens.js';

interface PageProps {
  page: PageType;
}

export function Page({ page }: PageProps) {
  return (
    <div
      className="page"
      style={{
        width: PAGE_PX.width,
        minHeight: PAGE_PX.height,
        position: 'relative' as const,
        overflow: 'hidden',
        background: COLORS.background,
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        marginBottom: '20px',
        padding: `${PAGE_PX.marginTop}px ${PAGE_PX.marginRight}px ${PAGE_PX.marginBottom}px ${PAGE_PX.marginLeft}px`,
        boxSizing: 'border-box' as const,
      }}
    >
      {/* Content area — use normal flow, not absolute positioning */}
      <div style={{ position: 'relative' }}>
        {page.blocks.map((pb, idx) => (
          <FlowBlockRenderer key={`${pb.block.id}-${pb.splitIndex}`} positionedBlock={pb} />
        ))}
      </div>

      {/* Page number */}
      <div
        className="page-number"
        style={{
          position: 'absolute',
          bottom: `${PAGE_PX.marginBottom / 2}px`,
          right: `${PAGE_PX.marginRight}px`,
          fontFamily: "'Inter', sans-serif",
          fontSize: '8px',
          color: COLORS.textMuted,
        }}
      >
        {page.pageNumber}
      </div>
    </div>
  );
}

/**
 * Renders a block using normal CSS flow instead of absolute positioning.
 * The yOffset from pagination is used only to decide page membership,
 * not for visual positioning. This avoids overlapping when Pretext
 * measurement doesn't exactly match CSS rendering.
 */
function FlowBlockRenderer({ positionedBlock: pb }: { positionedBlock: PositionedBlock }) {
  // We ignore yOffset and heightPx — let CSS flow handle layout
  // The pagination engine decides which page a block lands on,
  // but within a page we use normal document flow.

  if (pb.isSplit && pb.splitIndex > 0) {
    return (
      <div style={{ borderTop: `1px solid ${COLORS.borderLight}`, paddingTop: 6 }}>
        <BlockRenderer positionedBlock={pb} />
      </div>
    );
  }

  return <BlockRenderer positionedBlock={pb} />;
}
