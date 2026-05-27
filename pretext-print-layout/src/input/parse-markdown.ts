import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import type { Root } from 'mdast';

/**
 * Parse a Markdown string into an MDAST (Markdown Abstract Syntax Tree).
 * Uses remark-gfm for GFM tables, strikethrough, autolinks, and task lists.
 */
export function parseMarkdown(markdown: string): Root {
  const processor = unified().use(remarkParse).use(remarkGfm);
  const tree = processor.parse(markdown);
  return tree as Root;
}
