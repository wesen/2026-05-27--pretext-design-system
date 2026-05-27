import React from 'react';
import type { HeadingBlock } from '../input/content-model.js';
import { HEADING_CONFIGS, COLORS } from '../theme/tokens.js';

interface HeadingProps {
  block: HeadingBlock;
  style: React.CSSProperties;
}

export function Heading({ block, style }: HeadingProps) {
  const config = HEADING_CONFIGS[block.level];

  const Tag = `h${block.level}` as keyof React.JSX.IntrinsicElements;

  return React.createElement(Tag, {
    style: {
      ...style,
      fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
      fontSize: config.fontSize,
      fontWeight: config.fontWeight,
      lineHeight: `${config.lineHeight}px`,
      letterSpacing: config.letterSpacing,
      color: COLORS.text,
      marginTop: `${config.spacingBefore}px`,
      marginBottom: `${config.spacingAfter}px`,
      textAlign: 'left' as const,
    },
    children: block.text,
  });
}
