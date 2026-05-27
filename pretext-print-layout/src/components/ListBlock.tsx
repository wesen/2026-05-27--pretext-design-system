import React from 'react';
import type { ListBlock as ListBlockType, ContentBlock } from '../input/content-model.js';
import { InlineContentRenderer } from './ProseBlock.js';
import { BlockRenderer } from './BlockRenderer.js';

interface ListBlockProps {
  block: ListBlockType;
  style: React.CSSProperties;
}

export function ListBlockComponent({ block, style }: ListBlockProps) {
  const Tag = block.ordered ? 'ol' : 'ul';

  return (
    <div style={style}>
      <Tag
        style={{
          fontFamily: "'Newsreader', Georgia, serif",
          fontSize: '10.5px',
          lineHeight: '16px',
          paddingLeft: '24px',
          margin: 0,
        }}
        start={block.start}
      >
        {block.items.map((item, idx) => (
          <li key={idx} style={{ marginBottom: '4px' }}>
            <InlineContentRenderer content={item.content} />
            {item.children.length > 0 && (
              <div style={{ marginTop: '4px' }}>
                {item.children.map((child) => (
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
            )}
          </li>
        ))}
      </Tag>
    </div>
  );
}
