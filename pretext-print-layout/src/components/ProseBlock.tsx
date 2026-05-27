import React from 'react';
import type { ProseBlock, InlineContent } from '../input/content-model.js';
import { COLORS } from '../theme/tokens.js';

interface ProseBlockProps {
  block: ProseBlock;
  style: React.CSSProperties;
}

export function ProseBlockComponent({ block, style }: ProseBlockProps) {
  return (
    <div
      style={{
        ...style,
        fontFamily: "'Newsreader', Georgia, serif",
        fontSize: '10.5px',
        lineHeight: '16px',
        color: COLORS.text,
        marginBottom: '12px',
        hyphens: 'auto' as const,
        WebkitHyphens: 'auto' as const,
      }}
    >
      <InlineContentRenderer content={block.inlineContent} />
    </div>
  );
}

export function InlineContentRenderer({ content }: { content: InlineContent[] }) {
  return (
    <>
      {content.map((node, i) => {
        switch (node.type) {
          case 'text':
            return <React.Fragment key={i}>{node.value}</React.Fragment>;
          case 'bold':
            return (
              <strong key={i} style={{ fontWeight: 700 }}>
                <InlineContentRenderer content={node.children} />
              </strong>
            );
          case 'italic':
            return (
              <em key={i}>
                <InlineContentRenderer content={node.children} />
              </em>
            );
          case 'code':
            return (
              <code
                key={i}
                style={{
                  fontFamily: "'JetBrains Mono', Menlo, monospace",
                  fontSize: '9.5px',
                  color: COLORS.inlineCodeText,
                  backgroundColor: COLORS.inlineCodeBg,
                  padding: '1px 4px',
                  borderRadius: '2px',
                  letterSpacing: '0.02em',
                }}
              >
                {node.value}
              </code>
            );
          case 'link':
            return (
              <a
                key={i}
                href={node.url}
                style={{ color: COLORS.text, textDecoration: 'underline' }}
              >
                <InlineContentRenderer content={node.children} />
              </a>
            );
          case 'break':
            return <br key={i} />;
          default:
            return null;
        }
      })}
    </>
  );
}
