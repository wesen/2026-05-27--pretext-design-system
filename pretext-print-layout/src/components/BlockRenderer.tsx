import React from 'react';
import type { PositionedBlock } from '../input/content-model.js';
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
  // No absolute positioning — blocks flow naturally within the page
  switch (pb.block.type) {
    case 'heading':
      return <Heading block={pb.block} />;
    case 'prose':
      return <ProseBlockComponent block={pb.block} />;
    case 'code':
      return <CodeBlockComponent block={pb.block} />;
    case 'table':
      return <TableBlockComponent block={pb.block} />;
    case 'callout':
      return <CalloutBlockComponent block={pb.block} />;
    case 'list':
      return <ListBlockComponent block={pb.block} />;
    case 'image':
      return (
        <div style={{ textAlign: 'center', color: '#999', padding: '12px 0' }}>
          [Image: {pb.block.alt ?? pb.block.url}]
        </div>
      );
    case 'horizontal-rule':
      return <HorizontalRuleComponent />;
    default:
      return null;
  }
}
