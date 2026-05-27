import React from 'react';
import type { CalloutBlock as CalloutBlockType, ContentBlock, PositionedBlock } from '../input/content-model.js';
import { BlockRenderer } from './BlockRenderer.js';
import { COLORS } from '../theme/tokens.js';

const CALLOUT_VARIANTS = {
  note: { borderColor: COLORS.calloutNote, label: 'Note', bgColor: COLORS.calloutNoteBg },
  warning: { borderColor: COLORS.calloutWarning, label: 'Warning', bgColor: COLORS.calloutWarningBg },
  summary: { borderColor: COLORS.calloutSummary, label: 'Summary', bgColor: COLORS.calloutSummaryBg },
  quote: { borderColor: COLORS.border, label: '', bgColor: COLORS.calloutDefaultBg },
  default: { borderColor: COLORS.border, label: '', bgColor: COLORS.calloutDefaultBg },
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
        borderLeft: `2px solid ${variant.borderColor}`,
        backgroundColor: variant.bgColor,
        padding: '12px 18px',
        marginLeft: '12px',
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
