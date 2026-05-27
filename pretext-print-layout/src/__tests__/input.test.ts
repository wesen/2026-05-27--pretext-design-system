import { describe, it, expect } from 'vitest';
import { parseMarkdown } from '../input/parse-markdown.js';
import { mdastToBlocks } from '../input/mdast-to-blocks.js';
import type {
  HeadingBlock,
  ProseBlock,
  CodeBlock,
  TableBlock,
  ListBlock,
  CalloutBlock,
} from '../input/content-model.js';

describe('parseMarkdown', () => {
  it('parses a heading', () => {
    const md = '# Hello World';
    const tree = parseMarkdown(md);
    expect(tree.children).toHaveLength(1);
    expect(tree.children[0].type).toBe('heading');
  });

  it('parses multiple blocks', () => {
    const md = `# Title

Some paragraph text.

\`\`\`go
func main() {}
\`\`\``;

    const tree = parseMarkdown(md);
    expect(tree.children).toHaveLength(3);
    expect(tree.children[0].type).toBe('heading');
    expect(tree.children[1].type).toBe('paragraph');
    expect(tree.children[2].type).toBe('code');
  });
});

describe('mdastToBlocks', () => {
  it('converts headings with correct levels', () => {
    const md = `# H1
## H2
### H3
#### H4`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    expect(blocks).toHaveLength(4);

    const levels = blocks.map((b) => (b as HeadingBlock).level);
    expect(levels).toEqual([1, 2, 3, 4]);
  });

  it('converts paragraphs to prose blocks', () => {
    const md = 'This is a paragraph.';
    const blocks = mdastToBlocks(parseMarkdown(md));

    expect(blocks).toHaveLength(1);
    const block = blocks[0] as ProseBlock;
    expect(block.type).toBe('prose');
    expect(block.inlineContent).toHaveLength(1);
    expect(block.inlineContent[0]).toEqual({ type: 'text', value: 'This is a paragraph.' });
  });

  it('converts code blocks with language', () => {
    const md = '```common-lisp\n(defun hello () "hi")\n```';
    const blocks = mdastToBlocks(parseMarkdown(md));

    expect(blocks).toHaveLength(1);
    const block = blocks[0] as CodeBlock;
    expect(block.type).toBe('code');
    expect(block.language).toBe('common-lisp');
    expect(block.text).toContain('defun');
  });

  it('converts tables', () => {
    const md = `| A | B |
|---|---|
| 1 | 2 |
| 3 | 4 |`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    expect(blocks).toHaveLength(1);

    const block = blocks[0] as TableBlock;
    expect(block.type).toBe('table');
    expect(block.columns).toHaveLength(2);
    expect(block.rows).toHaveLength(3); // header + 2 data rows
  });

  it('converts lists', () => {
    const md = `- item 1
- item 2
- item 3`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    expect(blocks).toHaveLength(1);

    const block = blocks[0] as ListBlock;
    expect(block.type).toBe('list');
    expect(block.ordered).toBe(false);
    expect(block.items).toHaveLength(3);
  });

  it('converts ordered lists', () => {
    const md = `1. first
2. second`;

    const blocks = mdastToBlocks(parseMarkdown(md));
    const block = blocks[0] as ListBlock;
    expect(block.ordered).toBe(true);
    expect(block.items).toHaveLength(2);
  });

  it('converts blockquotes to callout blocks', () => {
    const md = '> This is a quote';
    const blocks = mdastToBlocks(parseMarkdown(md));

    expect(blocks).toHaveLength(1);
    const block = blocks[0] as CalloutBlock;
    expect(block.type).toBe('callout');
    expect(block.variant).toBe('default');
  });

  it('detects callout variants from markers', () => {
    const md = '> [!NOTE] This is a note';
    const blocks = mdastToBlocks(parseMarkdown(md));

    const block = blocks[0] as CalloutBlock;
    expect(block.variant).toBe('note');
  });

  it('handles inline formatting', () => {
    const md = 'This has **bold** and *italic* and `code`.';
    const blocks = mdastToBlocks(parseMarkdown(md));

    const block = blocks[0] as ProseBlock;
    expect(block.inlineContent).toHaveLength(7); // text, bold, text, italic, text, code, text
  });

  it('handles thematic breaks', () => {
    const md = `above

---

below`;
    const blocks = mdastToBlocks(parseMarkdown(md));
    expect(blocks).toHaveLength(3);
    expect(blocks[1].type).toBe('horizontal-rule');
  });

  it('handles page break comments', () => {
    const md = `above

<!-- page-break -->

below`;
    const blocks = mdastToBlocks(parseMarkdown(md));
    expect(blocks).toHaveLength(3);
    expect(blocks[1].type).toBe('page-break');
  });
});
