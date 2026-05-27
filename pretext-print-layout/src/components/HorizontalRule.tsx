import React from 'react';
import { COLORS } from '../theme/tokens.js';

export function HorizontalRuleComponent() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '4px 0',
        marginBottom: '12px',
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
