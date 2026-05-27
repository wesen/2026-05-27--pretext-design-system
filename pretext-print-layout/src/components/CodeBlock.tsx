import React from 'react';
import type { CodeBlock as CodeBlockType } from '../input/content-model.js';
import { COLORS } from '../theme/tokens.js';

interface CodeBlockProps {
  block: CodeBlockType;
}

export function CodeBlockComponent({ block }: CodeBlockProps) {
  const lines = block.text.split('\n');

  return (
    <div
      className="code-block"
      style={{
        fontFamily: "'JetBrains Mono', Menlo, monospace",
        fontSize: '9px',
        lineHeight: '14px',
        backgroundColor: COLORS.codeBackground,
        borderLeft: `2px solid ${COLORS.border}`,
        padding: '12px 18px',
        borderRadius: 0,
        overflow: 'hidden',
        marginBottom: '12px',
      }}
    >
      {block.language && block.language !== 'text' && (
        <div
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize: '7px',
            color: COLORS.textMuted,
            textTransform: 'uppercase' as const,
            letterSpacing: '0.05em',
            marginBottom: '8px',
            opacity: 0.6,
          }}
        >
          {formatLanguageName(block.language)}
        </div>
      )}
      {lines.map((line, idx) => (
        <div key={idx} style={{ display: 'flex' }}>
          <span
            style={{
              display: 'inline-block',
              width: '28px',
              textAlign: 'right' as const,
              paddingRight: '10px',
              color: COLORS.textMuted,
              userSelect: 'none' as const,
              flexShrink: 0,
              opacity: 0.4,
              fontSize: '8px',
            }}
          >
            {idx + 1}
          </span>
          <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {line || '\u00A0'}
          </span>
        </div>
      ))}
    </div>
  );
}

function formatLanguageName(lang: string): string {
  const names: Record<string, string> = {
    'common-lisp': 'Common Lisp',
    'lisp': 'Lisp',
    'go': 'Go',
    'typescript': 'TypeScript',
    'javascript': 'JavaScript',
    'python': 'Python',
    'bash': 'Shell',
    'sh': 'Shell',
    'text': '',
  };
  return names[lang] ?? lang.charAt(0).toUpperCase() + lang.slice(1);
}
