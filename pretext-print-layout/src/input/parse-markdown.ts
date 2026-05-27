import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import type { Root } from 'mdast';

/**
 * Strip YAML frontmatter from markdown string.
 */
function stripFrontmatter(md: string): string {
  return md.replace(/^---\n[\s\S]*?\n---\n?/, '');
}

/**
 * Parse a Markdown string into an MDAST (Markdown Abstract Syntax Tree).
 * Uses remark-gfm for GFM tables, strikethrough, autolinks, and task lists.
 * Strips YAML frontmatter before parsing.
 */
export function parseMarkdown(markdown: string): Root {
  const cleaned = stripFrontmatter(markdown);
  const processor = unified().use(remarkParse).use(remarkGfm);
  const tree = processor.parse(cleaned);
  return tree as Root;
}
