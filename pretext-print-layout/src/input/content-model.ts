// ─── Inline content ──────────────────────────────────────────

/** Inline content within prose, list items, or callouts */
export type InlineContent =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineContent[] }
  | { type: 'italic'; children: InlineContent[] }
  | { type: 'code'; value: string }
  | { type: 'link'; url: string; children: InlineContent[] }
  | { type: 'break' };

// ─── Block types ─────────────────────────────────────────────

export type ContentBlock =
  | HeadingBlock
  | ProseBlock
  | CodeBlock
  | TableBlock
  | CalloutBlock
  | ListBlock
  | ImageBlock
  | HorizontalRuleBlock
  | PageBreakBlock;

export interface HeadingBlock {
  type: 'heading';
  id: string;
  level: 1 | 2 | 3 | 4;
  text: string;
  children: InlineContent[];
}

export interface ProseBlock {
  type: 'prose';
  id: string;
  inlineContent: InlineContent[];
}

export interface CodeBlock {
  type: 'code';
  id: string;
  language: string;
  text: string;
}

export interface TableBlock {
  type: 'table';
  id: string;
  columns: TableColumn[];
  rows: TableRow[];
  hasHeader: boolean;
}

export interface TableColumn {
  align: 'left' | 'center' | 'right';
}

export interface TableRow {
  cells: TableCell[];
}

export interface TableCell {
  inlineContent: InlineContent[];
}

export interface CalloutBlock {
  type: 'callout';
  id: string;
  variant: 'note' | 'warning' | 'summary' | 'quote' | 'default';
  children: ContentBlock[];
}

export interface ListBlock {
  type: 'list';
  id: string;
  ordered: boolean;
  start?: number;
  items: ListItem[];
}

export interface ListItem {
  content: InlineContent[];
  children: ContentBlock[];
}

export interface ImageBlock {
  type: 'image';
  id: string;
  url: string;
  alt?: string;
  caption?: string;
  widthPx?: number;
  heightPx?: number;
}

export interface HorizontalRuleBlock {
  type: 'horizontal-rule';
  id: string;
}

export interface PageBreakBlock {
  type: 'page-break';
  id: string;
}

// ─── Measurement ─────────────────────────────────────────────

export interface BlockMeasurement {
  blockId: string;
  heightPx: number;
  lineCount: number;
  minHeightPx: number;
}

// ─── Pagination ──────────────────────────────────────────────

export interface Page {
  pageNumber: number;
  blocks: PositionedBlock[];
  remainingHeightPx: number;
}

export interface PositionedBlock {
  block: ContentBlock;
  yOffset: number;
  heightPx: number;
  isSplit: boolean;
  splitIndex: number;
  splitTotal: number;
}

// ─── Helpers ─────────────────────────────────────────────────

let _nextId = 0;

export function generateId(): string {
  return `block-${++_nextId}`;
}

/** Extract plain text from inline content */
export function extractInlineText(content: InlineContent[]): string {
  return content
    .map((node) => {
      switch (node.type) {
        case 'text':
          return node.value;
        case 'bold':
        case 'italic':
          return extractInlineText(node.children);
        case 'code':
          return node.value;
        case 'link':
          return extractInlineText(node.children);
        case 'break':
          return '\n';
      }
    })
    .join('');
}

/** Extract plain text from a heading (convenience) */
export function extractText(block: { children: InlineContent[] } | { text: string }): string {
  if ('text' in block) return block.text;
  return extractInlineText(block.children);
}
