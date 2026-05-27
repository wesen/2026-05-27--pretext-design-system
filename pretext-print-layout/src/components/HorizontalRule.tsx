import React from 'react';
import { COLORS } from '../theme/tokens.js';

interface HorizontalRuleProps {
  style: React.CSSProperties;
}

export function HorizontalRuleComponent({ style }: HorizontalRuleProps) {
  return (
    <div
      style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        padding: '4px 0',
      }}
    >
      <div
        style={{
          flex: 1,
          height: '1px',
          backgroundColor: COLORS.borderLight,
        }}
      />
    </div>
  );
}
