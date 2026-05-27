import React from 'react';
import type { Page as PageType } from '../input/content-model.js';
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
        height: PAGE_PX.height,
        position: 'relative' as const,
        overflow: 'hidden',
        background: COLORS.background,
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        marginBottom: '20px',
        padding: `${PAGE_PX.marginTop}px ${PAGE_PX.marginRight}px ${PAGE_PX.marginBottom}px ${PAGE_PX.marginLeft}px`,
        boxSizing: 'border-box' as const,
      }}
    >
      {/* Content area */}
      <div style={{ position: 'relative', height: PAGE_PX.contentHeight }}>
        {page.blocks.map((pb, idx) => (
          <BlockRenderer key={`${pb.block.id}-${pb.splitIndex}`} positionedBlock={pb} />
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
