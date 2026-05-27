import React from 'react';
import type { PositionedBlock, ContentBlock } from '../input/content-model.js';
import { Heading } from './Heading.js';
import { ProseBlockComponent } from './ProseBlock.js';
import { CodeBlockComponent } from './CodeBlock.js';
import { TableBlockComponent } from './TableBlock.js';
import { CalloutBlockComponent } from './CalloutBlock.js';
import { ListBlockComponent } from './ListBlock.js';
import { HorizontalRuleComponent } from './HorizontalRule.js';

interface BlockRendererProps {
  positionedBlock: PositionedBlock;
}

export function BlockRenderer({ positionedBlock: pb }: BlockRendererProps) {
  const style: React.CSSProperties = {
    position: 'absolute',
    top: pb.yOffset,
    left: 0,
    right: 0,
    minHeight: pb.heightPx,
    overflow: 'hidden',
  };

  switch (pb.block.type) {
    case 'heading':
      return <Heading block={pb.block} style={style} />;
    case 'prose':
      return <ProseBlockComponent block={pb.block} style={style} />;
    case 'code':
      return <CodeBlockComponent block={pb.block} style={style} />;
    case 'table':
      return <TableBlockComponent block={pb.block} style={style} />;
    case 'callout':
      return <CalloutBlockComponent block={pb.block} style={style} />;
    case 'list':
      return <ListBlockComponent block={pb.block} style={style} />;
    case 'image':
      return (
        <div style={{ ...style, textAlign: 'center', color: '#999' }}>
          [Image: {pb.block.alt ?? pb.block.url}]
        </div>
      );
    case 'horizontal-rule':
      return <HorizontalRuleComponent style={style} />;
    default:
      return null;
  }
}
