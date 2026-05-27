import type { Root, PhrasingContent } from 'mdast';
import type {
  ContentBlock,
  InlineContent,
  HeadingBlock,
  ProseBlock,
  CodeBlock,
  TableBlock,
  CalloutBlock,
  ListBlock,
  ListItem,
  TableColumn,
  TableRow,
  TableCell,
  HorizontalRuleBlock,
  PageBreakBlock,
  ImageBlock,
} from './content-model.js';
import { generateId, extractInlineText } from './content-model.js';

/**
 * Convert an MDAST tree into typed content blocks.
 */
export function mdastToBlocks(tree: Root): ContentBlock[] {
  const blocks: ContentBlock[] = [];

  for (const child of tree.children) {
    const block = convertNode(child);
    if (block) blocks.push(block);
  }

  return blocks;
}

// ─── Node → Block conversion ─────────────────────────────────

function convertNode(node: Root['children'][number]): ContentBlock | null {
  switch (node.type) {
    case 'heading':
      return convertHeading(node);
    case 'paragraph':
      return convertParagraph(node);
    case 'code':
      return convertCode(node);
    case 'table':
      return convertTable(node);
    case 'blockquote':
      return convertBlockquote(node);
    case 'list':
      return convertList(node);
    case 'image':
      return convertImage(node);
    case 'thematicBreak':
      return { type: 'horizontal-rule', id: generateId() } as HorizontalRuleBlock;
    case 'html':
      if (isPageBreakComment(node.value)) {
        return { type: 'page-break', id: generateId() } as PageBreakBlock;
      }
      return null;
    default:
      return null;
  }
}

function convertHeading(node: { depth: number; children: PhrasingContent[] }): HeadingBlock {
  const level = Math.min(node.depth, 4) as 1 | 2 | 3 | 4;
  const children = convertInline(node.children);
  const text = extractInlineText(children);
  return { type: 'heading', id: generateId(), level, text, children };
}

function convertParagraph(node: { children: PhrasingContent[] }): ProseBlock {
  return {
    type: 'prose',
    id: generateId(),
    inlineContent: convertInline(node.children),
  };
}

function convertCode(node: { lang?: string | null; value: string }): CodeBlock {
  return {
    type: 'code',
    id: generateId(),
    language: node.lang ?? 'text',
    text: node.value,
  };
}

function convertTable(node: Root['children'][number]): TableBlock {
  if (node.type !== 'table') throw new Error('Expected table node');
  const tNode = node as { align?: (string | null)[]; children: { children: { children: PhrasingContent[] }[] }[] };
  const columns: TableColumn[] = (tNode.align ?? []).map((a) => ({
    align: (a as 'left' | 'center' | 'right') ?? 'left',
  }));

  const rows: TableRow[] = tNode.children.map((row) => ({
    cells: row.children.map((cell) => ({
      inlineContent: convertInline(cell.children),
    })),
  }));

  // Infer column count from the first row if align is missing
  if (columns.length === 0 && rows.length > 0) {
    const numCols = rows[0].cells.length;
    for (let i = 0; i < numCols; i++) {
      columns.push({ align: 'left' });
    }
  }

  return {
    type: 'table',
    id: generateId(),
    columns,
    rows,
    hasHeader: true, // Markdown tables always have a header row
  };
}

function convertBlockquote(node: { children: Root['children'] }): CalloutBlock {
  const innerBlocks: ContentBlock[] = [];
  const variant = detectCalloutVariant(node);

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    // If this is the first paragraph and we detected a callout marker,
    // strip the marker text from the inline content
    if (i === 0 && child.type === 'paragraph' && variant !== 'default') {
      const inlineNodes = convertInline((child as { children: PhrasingContent[] }).children);
      const stripped = stripCalloutMarker(inlineNodes, variant);
      if (stripped.length > 0) {
        innerBlocks.push({
          type: 'prose',
          id: generateId(),
          inlineContent: stripped,
        });
      }
    } else {
      const block = convertNode(child);
      if (block) innerBlocks.push(block);
    }
  }

  return {
    type: 'callout',
    id: generateId(),
    variant,
    children: innerBlocks,
  };
}

function convertList(node: Root['children'][number]): ListBlock {
  if (node.type !== 'list') throw new Error('Expected list node');
  const lNode = node as { ordered?: boolean | null; start?: number | null; children: { children: (PhrasingContent | Root['children'][number])[] }[] };
  const items: ListItem[] = lNode.children.map((item) => {
    const inlineNodes: PhrasingContent[] = [];
    const nestedBlocks: ContentBlock[] = [];

    for (const child of item.children) {
      if (child.type === 'paragraph') {
        inlineNodes.push(...(child as { children: PhrasingContent[] }).children);
      } else if (child.type === 'list') {
        nestedBlocks.push(convertList(child));
      } else {
        const block = convertNode(child as Root['children'][number]);
        if (block) nestedBlocks.push(block);
      }
    }

    return {
      content: convertInline(inlineNodes),
      children: nestedBlocks,
    };
  });

  return {
    type: 'list',
    id: generateId(),
    ordered: lNode.ordered ?? false,
    start: lNode.start ?? undefined,
    items,
  };
}

function convertImage(node: { url: string; alt?: string | null }): ImageBlock {
  return {
    type: 'image',
    id: generateId(),
    url: node.url,
    alt: node.alt ?? undefined,
  };
}

// ─── Inline content conversion ───────────────────────────────

function convertInline(nodes: PhrasingContent[]): InlineContent[] {
  return nodes.map(convertInlineNode).filter((n): n is InlineContent => n !== null);
}

function convertInlineNode(node: PhrasingContent): InlineContent | null {
  switch (node.type) {
    case 'text':
      return { type: 'text', value: node.value };
    case 'strong':
      return { type: 'bold', children: convertInline(node.children) };
    case 'emphasis':
      return { type: 'italic', children: convertInline(node.children) };
    case 'inlineCode':
      return { type: 'code', value: node.value };
    case 'link':
      return { type: 'link', url: node.url, children: convertInline(node.children) };
    case 'break':
      return { type: 'break' };
    // Skip images, html, and other inline types for now
    default:
      return null;
  }
}

// ─── Helpers ─────────────────────────────────────────────────

type AlignType = 'left' | 'center' | 'right' | null;

function isPageBreakComment(html: string): boolean {
  return /<!--\s*page-break\s*-->/.test(html);
}

function detectCalloutVariant(node: { children: Root['children'] }): CalloutBlock['variant'] {
  // Check if first child paragraph starts with [!NOTE], [!WARNING], etc.
  const firstChild = node.children[0];
  if (firstChild?.type === 'paragraph') {
    const firstInline = convertInline((firstChild as { children: PhrasingContent[] }).children);
    const text = extractInlineText(firstInline);
    if (/^\[!NOTE\]/i.test(text)) return 'note';
    if (/^\[!WARNING\]/i.test(text)) return 'warning';
    if (/^\[!SUMMARY\]/i.test(text)) return 'summary';
  }
  return 'default';
}

/**
 * Strip the callout marker (e.g. [!NOTE], [!SUMMARY]) from inline content.
 * The marker appears as text at the beginning of the first inline node.
 */
function stripCalloutMarker(
  content: InlineContent[],
  _variant: CalloutBlock['variant'],
): InlineContent[] {
  if (content.length === 0) return content;

  const first = content[0];
  if (first.type === 'text') {
    // Remove the marker and any trailing whitespace
    const stripped = first.value.replace(/^\[!\w+\]\s*/, '');
    if (stripped.length === 0) {
      // Marker was the entire first node — drop it
      return content.slice(1);
    }
    return [{ type: 'text', value: stripped }, ...content.slice(1)];
  }

  return content;
}
