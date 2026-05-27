import React from 'react';
import type { CalloutBlock as CalloutBlockType, ContentBlock, PositionedBlock } from '../input/content-model.js';
import { BlockRenderer } from './BlockRenderer.js';
import { COLORS } from '../theme/tokens.js';

const CALLOUT_VARIANTS = {
  note: { borderColor: COLORS.calloutNote, label: 'Note', bgColor: '#f0f4ff' },
  warning: { borderColor: COLORS.calloutWarning, label: 'Warning', bgColor: '#fef2f2' },
  summary: { borderColor: COLORS.calloutSummary, label: 'Summary', bgColor: '#f0fdf4' },
  quote: { borderColor: COLORS.border, label: '', bgColor: COLORS.codeBackground },
  default: { borderColor: COLORS.border, label: '', bgColor: COLORS.codeBackground },
} as const;

interface CalloutBlockProps {
  block: CalloutBlockType;
  style: React.CSSProperties;
}

export function CalloutBlockComponent({ block, style }: CalloutBlockProps) {
  const variant = CALLOUT_VARIANTS[block.variant];

  return (
    <div
      style={{
        ...style,
        borderLeft: `3px solid ${variant.borderColor}`,
        backgroundColor: variant.bgColor,
        padding: '12px 18px',
        marginLeft: '18px',
      }}
    >
      {variant.label && (
        <div
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize: '8px',
            fontWeight: 600,
            letterSpacing: '0.05em',
            textTransform: 'uppercase' as const,
            color: variant.borderColor,
            marginBottom: '6px',
          }}
        >
          {variant.label}
        </div>
      )}
      {block.children.map((child) => (
        <BlockRenderer
          key={child.id}
          positionedBlock={{
            block: child,
            yOffset: 0,
            heightPx: 0,
            isSplit: false,
            splitIndex: 0,
            splitTotal: 1,
          }}
        />
      ))}
    </div>
  );
}
