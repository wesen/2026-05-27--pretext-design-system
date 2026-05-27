---
Title: ""
Ticket: ""
Status: ""
Topics: []
DocType: ""
Intent: ""
Owners: []
RelatedFiles:
    - Path: ../../../../../../../go-go-golems/go-go-parc/Projects/2026/05/26/ARTICLE - Book OCR Project Report - Structured Workflow Runtime and Manual PDF Repair.md
      Note: Target report that drives the content model and layout requirements
    - Path: ttmp/2026/05/27/PRETEXT-PRINT-LAYOUT-001--pretext-based-swiss-typography-print-layout-system-for-dense-programming-reports/sources/03-how-pretext-works.md
      Note: Detailed explanation of prepare/layout two-phase architecture and performance characteristics
    - Path: ttmp/2026/05/27/PRETEXT-PRINT-LAYOUT-001--pretext-based-swiss-typography-print-layout-system-for-dense-programming-reports/sources/06-github-readme.md
      Note: Primary Pretext API reference with complete TypeScript type signatures
ExternalSources: []
Summary: ""
LastUpdated: 0001-01-01T00:00:00Z
WhatFor: ""
WhenToUse: ""
---




# Pretext Print Layout System — Design and Implementation Guide

## Executive Summary

This document specifies a minimalist Swiss typography print layout system built with React, TypeScript, and the Pretext text measurement library. The system renders dense programming reports — multi-section technical documents with headings, prose paragraphs, code blocks, data tables, callout boxes, file path references, inline code, and embedded diagrams — as pixel-perfect HTML pages that also produce high-quality PDF output via the browser's print API.

The system is motivated by a concrete use case: rendering project reports like the Book OCR Project Report, a ~8000-word document with 23 sections containing Common Lisp code blocks, Markdown tables, Mermaid diagrams, file paths, blockquotes, and structured metadata. Current rendering relies on Pandoc → XeLaTeX → PDF, which produces adequate but typographically undifferentiated output. The goal is to replace this pipeline with a React-based renderer that uses Pretext for all text measurement, eliminating DOM reflow, and producing Swiss International Typographic Style layouts optimized for dense technical content.

**Key design decisions:**

1. **Pretext for all text measurement.** No DOM-based measurement anywhere. Every paragraph height, every table row, every code block is sized through Pretext's `prepare()` / `layout()` pipeline. This gives sub-millisecond layout recalculation and deterministic, testable output.

2. **Swiss International Typographic Style.** A strict baseline grid, asymmetric column layout, generous white space, restrained type palette (one serif, one monospace, one sans-serif), and a clear visual hierarchy derived from size and weight contrast rather than decoration.

3. **Content-type-aware block rendering.** Each Markdown block type (heading, paragraph, code, table, blockquote, list, image) maps to a dedicated React component with its own Pretext measurement strategy. Code blocks use monospace font preparation. Tables use per-column measurement. Prose uses rich-inline for mixed formatting.

4. **Single-pass paginated layout.** Pretext's speed allows a single-pass algorithm that flows content blocks through fixed-size pages, splitting blocks at page boundaries when necessary. No reflow passes needed.

5. **HTML-first, print-perfect.** The output is valid HTML that looks correct in the browser and prints perfectly via `window.print()` with `@media print` CSS. No server-side PDF generation.

---

## Problem Statement and Scope

### The problem

Technical project reports are text-dense documents that combine multiple content types within a single narrative flow. A typical report includes:

- **Section headings** at multiple levels (H1 through H4)
- **Prose paragraphs** with inline formatting: bold, italic, inline code, hyperlinks
- **Code blocks** (often Common Lisp, Go, or shell) that must preserve whitespace, indentation, and long lines
- **Data tables** with headers, alignment, and sometimes sparse cells
- **Blockquotes and callouts** (summary boxes, warnings, notes)
- **File paths** rendered as inline monospace text
- **Ordered and unordered lists** with nested sublists
- **Diagrams** (Mermaid flowcharts, architecture diagrams)
- **Structured metadata** (frontmatter fields, cross-references)

Rendering these documents well requires typographic decisions at every level. A heading must sit on the baseline grid. A code block must have consistent internal spacing even when lines wrap. A table must align columns precisely. A page break must not orphan a heading from its first paragraph. Current tools (Pandoc → LaTeX, raw HTML with CSS) handle this adequately but not excellently. They don't provide fine-grained control over line breaks within code blocks, or precise measurement of table column widths, or deterministic page break placement.

### Why Pretext

Pretext solves the measurement half of this problem. It provides:

- **Deterministic text measurement** without DOM reflow. Given text, font, and width, it returns exact height and line data.
- **Rich inline support** via `@chenglou/pretext/rich-inline`. Mixed-format text (bold + code + italic within one line) is measured as a single unit with correct whitespace collapse.
- **Variable-width line layout** via `layoutNextLine()`. Text can flow around obstacles — useful for callout boxes and sidebar annotations.
- **Sub-millisecond layout** after one-time preparation. A full report (~8000 words across ~50 blocks) can be re-laid-out in under 5ms total.
- **Framework agnostic** and **TypeScript-first**. Integrates cleanly with React without coupling.

### Scope

This system covers:

1. A React component library that accepts parsed Markdown AST (from `remark`/`unified`) and renders it as paginated Swiss-typography HTML.
2. A Pretext-backed measurement layer that provides deterministic block dimensions to the pagination engine.
3. A pagination engine that flows blocks through fixed-size pages with page-break constraints.
4. CSS variables and theming support for adjusting the typographic palette.
5. Print CSS that maps the paginated HTML to physical paper pages.

Out of scope (for now):

- Interactive editing or WYSIWYG editing of the report content.
- Server-side rendering or Node.js PDF generation.
- Arbitrary HTML input (only Markdown-derived AST is supported).
- Real-time collaborative editing.

---

## Swiss Typography Design System

### What is Swiss International Typographic Style?

Swiss typography (also called the International Typographic Style) emerged in the 1950s from the work of Max Miedinger, Josef Müller-Brockmann, and Adrian Frutiger. Its principles are:

1. **Clarity above all.** The content speaks. Typography serves readability, not decoration.
2. **Grid-based layout.** Every element aligns to a mathematical grid. Asymmetric layouts are intentional, not accidental.
3. **Limited type palette.** One or two typefaces. Variation through weight, size, and spacing — not through different fonts.
4. **Generous white space.** Breathing room between elements. Density comes from the content, not from cramming.
5. **Objective hierarchy.** Headings, body text, captions, and annotations are visually distinct through size and weight contrast.
6. **Left-aligned, ragged-right text.** No justified text. The ragged right edge creates a natural rhythm.

These principles map well to technical documents. A code block is visually distinct from prose not because it has a colored background, but because it uses a different typeface at a different size with different spacing. A heading stands out not because it is underlined or colored, but because it is larger and bolder.

### Type palette

The system uses three typefaces:

| Role | Typeface | Fallback | Usage |
|------|----------|----------|-------|
| **Serif body** | Newsreader (or Source Serif Pro) | Georgia, serif | All prose paragraphs, list items, table cells |
| **Monospace** | JetBrains Mono (or IBM Plex Mono) | Menlo, monospace | Code blocks, inline code, file paths |
| **Sans-serif** | Inter (or Helvetica Neue) | system-ui, sans-serif | Headings, captions, annotations, page numbers |

### Grid system

The page is divided into a 12-column grid with fixed margins and gutters:

```
Page width:    210mm (A4) or 8.5in (US Letter)
Page height:   297mm (A4) or 11in (US Letter)
Margins:       25mm top, 20mm bottom, 25mm left, 20mm right
Columns:       12 columns, 5mm gutter between columns
Baseline grid: 6pt (2.117mm) — all text sits on this grid
```

The baseline grid is the most important constraint. Every line of text — whether it's a heading, a paragraph line, a code line, or a table row — snaps to the baseline grid. This creates visual rhythm and consistency across the entire page.

### Typographic scale

The system uses a modular scale based on a 1.25 ratio:

| Element | Size | Line height | Leading | Font |
|---------|------|-------------|---------|------|
| H1 | 28pt | 36pt | 2 baselines | Sans bold |
| H2 | 22pt | 28pt | ~1.5 baselines | Sans bold |
| H3 | 17pt | 24pt | ~1.3 baselines | Sans semibold |
| H4 | 14pt | 20pt | ~1.1 baselines | Sans medium |
| Body prose | 10.5pt | 16pt | ~2.5 baselines | Serif regular |
| Code block | 9pt | 14pt | ~2.2 baselines | Mono regular |
| Table cell | 9.5pt | 14pt | ~2.2 baselines | Serif regular |
| Caption | 8pt | 12pt | ~1.9 baselines | Sans regular |
| Page number | 8pt | 12pt | — | Sans regular |

### Spacing rules

Spacing between blocks follows a strict hierarchy derived from the baseline grid:

```
H1 → H2 gap:       36pt (6 baselines)
H2 → H3 gap:       24pt (4 baselines)
H3 → body gap:     18pt (3 baselines)
Body → body gap:   12pt (2 baselines)
Code block padding: 12pt top/bottom, 18pt left/right
Table padding:      8pt cell, 4pt header
Blockquote indent:  18pt left, with 2pt left border
```

---

## Architecture Overview

### System layers

The system is organized into four layers, each with a clear responsibility:

```
┌──────────────────────────────────────────────────────────┐
│                    Presentation Layer                     │
│   React components: <Page>, <Heading>, <ProseBlock>,    │
│   <CodeBlock>, <TableBlock>, <CalloutBlock>, etc.        │
│   Renders measured+positioned blocks into HTML            │
├──────────────────────────────────────────────────────────┤
│                    Pagination Engine                      │
│   Flows blocks through fixed-size pages. Handles         │
│   page breaks, orphan/widow prevention, block splitting. │
│   Consumes block measurements from the measurement layer.│
├──────────────────────────────────────────────────────────┤
│                   Measurement Layer                       │
│   Wraps Pretext API. Provides measureBlock() that takes  │
│   a typed content block and returns { height, lines }.   │
│   Manages prepared text handles and cache.                │
├──────────────────────────────────────────────────────────┤
│                     Input Layer                           │
│   Markdown → AST parser (remark/unified). Produces a     │
│   typed content model: Section, ProseBlock, CodeBlock,   │
│   TableBlock, CalloutBlock, ImageBlock, etc.             │
└──────────────────────────────────────────────────────────┘
```

### Data flow

```
Markdown string
    │
    ▼
┌─────────────┐
│ remark/unified │  Parse Markdown to MDAST (Markdown AST)
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ Content Model │  Convert MDAST → typed blocks (ProseBlock, CodeBlock, etc.)
│  Converter    │  Assign block types, extract inline formatting
└─────┬───────┘
      │
      ▼
┌─────────────┐
│  Measurement  │  For each block, call Pretext prepare/layout
│    Layer     │  Store { blockId, heightPx, lineCount, lines[] }
└─────┬───────┘
      │
      ▼
┌─────────────┐
│  Pagination  │  Flow blocks into pages. Each page has a fixed height.
│   Engine    │  Split blocks at page boundaries if needed.
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ React Render │  Each page → <Page>. Each block → typed component.
│   + CSS      │  Absolute positioning within pages. Print CSS for PDF.
└─────────────┘
```

### Directory structure

```
pretext-print-layout/
├── src/
│   ├── input/                    # Layer 1: Markdown parsing
│   │   ├── parse-markdown.ts     # remark/unified pipeline config
│   │   ├── content-model.ts      # TypeScript types for content blocks
│   │   └── mdast-to-blocks.ts    # MDAST → typed blocks conversion
│   │
│   ├── measurement/              # Layer 2: Pretext measurement
│   │   ├── measure.ts            # Main measurement API
│   │   ├── measure-prose.ts      # Prose block measurement (rich-inline)
│   │   ├── measure-code.ts       # Code block measurement
│   │   ├── measure-table.ts      # Table column/row measurement
│   │   ├── fonts.ts              # Font constants and helpers
│   │   └── cache.ts              # Prepared text handle management
│   │
│   ├── pagination/               # Layer 3: Page flow engine
│   │   ├── paginate.ts           # Main pagination algorithm
│   │   ├── page-model.ts         # Page, PageBreak, SplitBlock types
│   │   └── constraints.ts        # Orphan/widow rules, min-lines
│   │
│   ├── components/               # Layer 4: React rendering
│   │   ├── Document.tsx          # Top-level document component
│   │   ├── Page.tsx              # Single page container
│   │   ├── Heading.tsx           # H1–H4 headings
│   │   ├── ProseBlock.tsx        # Paragraphs, list items
│   │   ├── CodeBlock.tsx         # Fenced code blocks
│   │   ├── TableBlock.tsx        # Markdown tables
│   │   ├── CalloutBlock.tsx      # Blockquotes / callouts
│   │   ├── ImageBlock.tsx        # Images and diagrams
│   │   ├── PageNumber.tsx        # Running page numbers
│   │   └── layout-styles.ts      # CSS-in-JS constants (grid, spacing)
│   │
│   ├── theme/                    # Typography and theme
│   │   ├── tokens.ts             # Design tokens (sizes, spacing, colors)
│   │   ├── grid.ts               # Grid calculations
│   │   └── fonts.css             # @font-face declarations
│   │
│   ├── hooks/                    # React hooks
│   │   ├── useMeasureDocument.ts # Top-level measurement hook
│   │   └── usePagination.ts      # Pagination state hook
│   │
│   └── index.ts                  # Public API exports
│
├── public/
│   └── fonts/                    # Self-hosted font files
│       ├── Newsreader-Regular.woff2
│       ├── Newsreader-Bold.woff2
│       ├── Newsreader-Italic.woff2
│       ├── Inter-Bold.woff2
│       ├── Inter-SemiBold.woff2
│       ├── Inter-Medium.woff2
│       ├── Inter-Regular.woff2
│       ├── JetBrainsMono-Regular.woff2
│       └── JetBrainsMono-Bold.woff2
│
├── package.json
├── tsconfig.json
└── vite.config.ts                # Vite for dev + build
```

---

## Content Model

### Why a typed content model

The MDAST (Markdown Abstract Syntax Tree) from `remark` is a generic tree of nodes. It represents the *syntax* of Markdown, not the *typographic intent* of the document. For a print layout system, we need a content model that captures typographic intent:

- A heading is not just a node with depth 1–6. It has a typographic role (section title, subsection title) and specific measurement requirements (snap to baseline grid, compute height with particular font and spacing).
- A code block is not just text in a fence. It has a language, needs monospace measurement, and has specific line-breaking rules (preserve whitespace, break at column width).
- A table is not just a node with align and children. It needs per-column width calculation, row height measurement, and header/body separation.

The content model bridges between MDAST syntax and typographic measurement.

### Block types

```typescript
// ─── Core types ──────────────────────────────────────────────

/** A single content block in the document */
type ContentBlock =
  | HeadingBlock
  | ProseBlock
  | CodeBlock
  | TableBlock
  | CalloutBlock
  | ListBlock
  | ImageBlock
  | HorizontalRuleBlock
  | PageBreakBlock;

/** Measurement result for any block */
interface BlockMeasurement {
  blockId: string;
  heightPx: number;
  lineCount: number;
  minHeightPx: number;  // minimum height before block can be split
}

/** A page in the paginated output */
interface Page {
  pageNumber: number;
  blocks: PositionedBlock[];
  remainingHeightPx: number;
}

/** A block positioned on a page */
interface PositionedBlock {
  block: ContentBlock;
  yOffset: number;     // top edge relative to page content area top
  heightPx: number;
  isSplit: boolean;    // true if this is a fragment of a split block
  splitIndex: number;  // which fragment (0 = first part)
  splitTotal: number;  // total number of fragments
}

// ─── Heading ─────────────────────────────────────────────────

interface HeadingBlock {
  type: 'heading';
  id: string;
  level: 1 | 2 | 3 | 4;
  text: string;
  children?: InlineContent[];
}

// ─── Prose (paragraph) ───────────────────────────────────────

interface ProseBlock {
  type: 'prose';
  id: string;
  inlineContent: InlineContent[];
}

/** Inline content within prose, list items, or callouts */
type InlineContent =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineContent[] }
  | { type: 'italic'; children: InlineContent[] }
  | { type: 'code'; value: string }        // inline code
  | { type: 'link'; url: string; children: InlineContent[] }
  | { type: 'break' };                     // hard line break (br)

// ─── Code block ──────────────────────────────────────────────

interface CodeBlock {
  type: 'code';
  id: string;
  language: string;       // e.g., 'common-lisp', 'go', 'bash'
  text: string;           // raw source code text
  highlightLines?: number[]; // optional line highlight indices
}

// ─── Table ───────────────────────────────────────────────────

interface TableBlock {
  type: 'table';
  id: string;
  columns: TableColumn[];
  rows: TableRow[];
  hasHeader: boolean;
}

interface TableColumn {
  align: 'left' | 'center' | 'right';
  // width is computed during measurement, not set here
}

interface TableRow {
  cells: TableCell[];
}

interface TableCell {
  inlineContent: InlineContent[];
}

// ─── Callout / Blockquote ────────────────────────────────────

interface CalloutBlock {
  type: 'callout';
  id: string;
  variant: 'note' | 'warning' | 'summary' | 'quote' | 'default';
  children: ContentBlock[];  // callouts can contain nested blocks
}

// ─── List ────────────────────────────────────────────────────

interface ListBlock {
  type: 'list';
  id: string;
  ordered: boolean;
  start?: number;          // starting number for ordered lists
  items: ListItem[];
}

interface ListItem {
  content: InlineContent[];
  children?: ContentBlock[];  // nested blocks (sublists, etc.)
}

// ─── Image ───────────────────────────────────────────────────

interface ImageBlock {
  type: 'image';
  id: string;
  url: string;
  alt?: string;
  caption?: string;
  widthPx?: number;       // natural width
  heightPx?: number;      // natural height
}

// ─── Utility blocks ──────────────────────────────────────────

interface HorizontalRuleBlock {
  type: 'horizontal-rule';
  id: string;
}

interface PageBreakBlock {
  type: 'page-break';
  id: string;
}
```

### MDAST to content model conversion

The conversion from MDAST to the typed content model is a recursive walk over the MDAST tree. The key mapping rules are:

| MDAST node type | Content model block | Notes |
|-----------------|---------------------|-------|
| `heading` | `HeadingBlock` | Level mapped directly |
| `paragraph` | `ProseBlock` | Children → `InlineContent[]` |
| `code` | `CodeBlock` | `lang` → `language`, `value` → `text` |
| `table` | `TableBlock` | Parse alignment, extract cells |
| `blockquote` | `CalloutBlock` | Check for callout marker (`> [!NOTE]`) |
| `list` | `ListBlock` | `ordered` flag, recurse items |
| `image` | `ImageBlock` | Extract `url`, `alt`, optional caption |
| `thematicBreak` | `HorizontalRuleBlock` | |
| `html` (comment) | `PageBreakBlock` | If comment contains `page-break` |

**Pseudocode for the converter:**

```typescript
function mdastToBlocks(tree: Root): ContentBlock[] {
  const blocks: ContentBlock[] = [];

  for (const child of tree.children) {
    switch (child.type) {
      case 'heading':
        blocks.push({
          type: 'heading',
          id: generateId(),
          level: child.depth as 1 | 2 | 3 | 4,
          text: extractText(child),
          children: convertInline(child.children),
        });
        break;

      case 'paragraph':
        blocks.push({
          type: 'prose',
          id: generateId(),
          inlineContent: convertInline(child.children),
        });
        break;

      case 'code':
        blocks.push({
          type: 'code',
          id: generateId(),
          language: child.lang ?? 'text',
          text: child.value,
        });
        break;

      case 'table':
        blocks.push(convertTable(child));
        break;

      case 'blockquote':
        blocks.push({
          type: 'callout',
          id: generateId(),
          variant: detectCalloutVariant(child),
          children: mdastToBlocks(child),  // recurse
        });
        break;

      case 'list':
        blocks.push(convertList(child));
        break;

      case 'image':
        blocks.push({
          type: 'image',
          id: generateId(),
          url: child.url,
          alt: child.alt ?? undefined,
        });
        break;

      case 'thematicBreak':
        blocks.push({ type: 'horizontal-rule', id: generateId() });
        break;

      case 'html':
        if (isPageBreakComment(child.value)) {
          blocks.push({ type: 'page-break', id: generateId() });
        }
        // Otherwise: skip raw HTML (out of scope)
        break;
    }
  }

  return blocks;
}

function convertInline(nodes: PhrasingContent[]): InlineContent[] {
  return nodes.map(node => {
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
      default:
        return { type: 'text', value: '' };
    }
  });
}
```

---

## Measurement Layer

### Design principles

The measurement layer is the heart of the system. It wraps Pretext's API and provides a single entry point:

```typescript
function measureBlock(block: ContentBlock, pageWidth: number): BlockMeasurement;
```

Every block type has a dedicated measurement strategy. The layer manages prepared text handles internally so that repeated measurements (e.g., during pagination trial runs) reuse cached preparation data.

### Font constants

All font references in the system go through a central font registry. This ensures the canvas font strings passed to Pretext match the CSS font declarations exactly.

```typescript
// src/measurement/fonts.ts

export const FONTS = {
  body: {
    regular: '10.5px Newsreader, Georgia, serif',
    bold: 'bold 10.5px Newsreader, Georgia, serif',
    italic: 'italic 10.5px Newsreader, Georgia, serif',
    boldItalic: 'bold italic 10.5px Newsreader, Georgia, serif',
  },
  heading: {
    h1: 'bold 28px Inter, Helvetica Neue, sans-serif',
    h2: 'bold 22px Inter, Helvetica Neue, sans-serif',
    h3: '600 17px Inter, Helvetica Neue, sans-serif',
    h4: '500 14px Inter, Helvetica Neue, sans-serif',
  },
  code: {
    regular: '9px "JetBrains Mono", Menlo, monospace',
    bold: 'bold 9px "JetBrains Mono", Menlo, monospace',
  },
  table: {
    regular: '9.5px Newsreader, Georgia, serif',
    bold: 'bold 9.5px Newsreader, Georgia, serif',
  },
  caption: {
    regular: '8px Inter, Helvetica Neue, sans-serif',
    italic: 'italic 8px Inter, Helvetica Neue, sans-serif',
  },
} as const;
```

### Cache management

Prepared text handles are cached by a composite key of (text content, font string). This is important because the same text may appear in multiple contexts (e.g., a heading also appears in a table of contents).

```typescript
// src/measurement/cache.ts

type CacheKey = string; // `${fontString}::${textHash}`

const handleCache = new Map<CacheKey, PreparedText | PreparedTextWithSegments>();

function getOrCreatePrepared(text: string, font: string): PreparedText {
  const key = `${font}::${hashText(text)}`;
  let prepared = handleCache.get(key);
  if (!prepared) {
    prepared = prepare(text, font);
    handleCache.set(key, prepared);
  }
  return prepared;
}

function getOrCreatePreparedWithSegments(
  text: string,
  font: string
): PreparedTextWithSegments {
  const key = `seg::${font}::${hashText(text)}`;
  let prepared = handleCache.get(key);
  if (!prepared) {
    prepared = prepareWithSegments(text, font);
    handleCache.set(key, prepared);
  }
  return prepared as PreparedTextWithSegments;
}
```

### Measuring prose blocks

Prose blocks contain inline content with mixed formatting (bold, italic, inline code, links). This is where Pretext's `rich-inline` helper becomes critical.

The rich-inline helper handles:
- Mixed fonts within a single line (e.g., body serif + inline monospace)
- Whitespace collapse at item boundaries
- Atomic items (inline code that shouldn't break mid-token)
- Per-item extra width (padding for inline code backgrounds)

```typescript
// src/measurement/measure-prose.ts

import {
  prepareRichInline,
  measureRichInlineStats,
  type RichInlineItem,
} from '@chenglou/pretext/rich-inline';

function convertToRichInlineItems(
  inlineContent: InlineContent[]
): RichInlineItem[] {
  const items: RichInlineItem[] = [];

  for (const node of inlineContent) {
    switch (node.type) {
      case 'text':
        items.push({ text: node.value, font: FONTS.body.regular });
        break;

      case 'bold':
        items.push({ text: extractText(node.children), font: FONTS.body.bold });
        break;

      case 'italic':
        items.push({
          text: extractText(node.children),
          font: FONTS.body.italic,
        });
        break;

      case 'code':
        // Inline code: monospace, atomic (never break), with padding
        items.push({
          text: node.value,
          font: FONTS.code.regular,
          break: 'never',
          extraWidth: 8, // 4px left + 4px right padding for background
        });
        break;

      case 'link':
        // Links render as regular text + underline decoration
        items.push({
          text: extractText(node.children),
          font: FONTS.body.regular,
        });
        break;

      case 'break':
        // Hard break: not modeled in rich-inline; handled at higher level
        break;
    }
  }

  return items;
}

function measureProseBlock(
  block: ProseBlock,
  pageWidth: number
): BlockMeasurement {
  const items = convertToRichInlineItems(block.inlineContent);

  if (items.length === 0) {
    return { blockId: block.id, heightPx: 0, lineCount: 0, minHeightPx: 0 };
  }

  const prepared = prepareRichInline(items);

  // Account for block-level padding (Swiss typography spacing)
  const contentWidth = pageWidth - PROSE_PADDING.left - PROSE_PADDING.right;

  const stats = measureRichInlineStats(prepared, contentWidth);
  const lineHeightPx = 16; // body line height in px
  const heightPx = stats.lineCount * lineHeightPx;

  // A prose block must show at least 2 lines before splitting
  const minHeightPx = 2 * lineHeightPx;

  return {
    blockId: block.id,
    heightPx: heightPx + PROSE_PADDING.top + PROSE_PADDING.bottom,
    lineCount: stats.lineCount,
    minHeightPx: minHeightPx + PROSE_PADDING.top,
  };
}
```

### Measuring code blocks

Code blocks are simpler: monospace font, preserve whitespace, no inline formatting. Each line of code becomes one line of text. Long lines wrap at the container width.

```typescript
// src/measurement/measure-code.ts

function measureCodeBlock(
  block: CodeBlock,
  pageWidth: number
): BlockMeasurement {
  const contentWidth = pageWidth - CODE_PADDING.left - CODE_PADDING.right;

  const prepared = getOrCreatePreparedWithSegments(
    block.text,
    FONTS.code.regular
  );

  // Use pre-wrap to preserve newlines and indentation
  // (this is set during prepare, not layout)
  const preparedWrapped = prepareWithSegments(
    block.text,
    FONTS.code.regular,
    { whiteSpace: 'pre-wrap' }
  );

  const { height, lineCount } = layout(preparedWrapped, contentWidth, CODE_LINE_HEIGHT);

  // A code block must show at least 3 lines before splitting
  const minHeightPx = 3 * CODE_LINE_HEIGHT + CODE_PADDING.top;

  return {
    blockId: block.id,
    heightPx: height + CODE_PADDING.top + CODE_PADDING.bottom,
    lineCount,
    minHeightPx,
  };
}
```

### Measuring tables

Tables require a two-pass measurement: first compute column widths, then measure row heights.

```typescript
// src/measurement/measure-table.ts

function measureTableBlock(
  block: TableBlock,
  pageWidth: number
): BlockMeasurement {
  const contentWidth = pageWidth - TABLE_PADDING.left - TABLE_PADDING.right;

  // Phase 1: Compute column widths
  const colWidths = computeColumnWidths(block, contentWidth);

  // Phase 2: Measure each row
  let totalHeight = TABLE_HEADER_HEIGHT; // header row
  let totalRows = 1; // header counts

  for (const row of block.rows) {
    let maxCellHeight = 0;

    for (let colIdx = 0; colIdx < row.cells.length; colIdx++) {
      const cell = row.cells[colIdx];
      const cellText = extractInlineText(cell.inlineContent);
      const colWidth = colWidths[colIdx] - TABLE_CELL_PADDING * 2;

      const prepared = getOrCreatePrepared(cellText, FONTS.table.regular);
      const { height } = layout(prepared, colWidth, TABLE_LINE_HEIGHT);
      maxCellHeight = Math.max(maxCellHeight, height);
    }

    totalHeight += maxCellHeight + TABLE_ROW_GAP;
    totalRows++;
  }

  // A table must show at least header + 2 data rows before splitting
  const minHeightPx = TABLE_HEADER_HEIGHT + 2 * (TABLE_LINE_HEIGHT + TABLE_ROW_GAP);

  return {
    blockId: block.id,
    heightPx: totalHeight + TABLE_PADDING.top + TABLE_PADDING.bottom,
    lineCount: totalRows,
    minHeightPx,
  };
}

function computeColumnWidths(
  table: TableBlock,
  availableWidth: number
): number[] {
  const numCols = table.columns.length;
  const widths = new Array(numCols).fill(0);

  // Measure natural width of each column from all cells
  const prepared = getOrCreatePreparedWithSegments(
    table.text,
    FONTS.table.regular
  );

  // First pass: compute max content width per column
  const maxWidths = new Array(numCols).fill(0);
  for (const row of table.rows) {
    for (let i = 0; i < row.cells.length; i++) {
      const cellText = extractInlineText(row.cells[i].inlineContent);
      const naturalWidth = measureNaturalWidth(
        getOrCreatePreparedWithSegments(cellText, FONTS.table.regular)
      );
      maxWidths[i] = Math.max(maxWidths[i], naturalWidth);
    }
  }

  // Distribute available width proportionally to natural widths
  const totalNatural = maxWidths.reduce((sum, w) => sum + w, 0);

  if (totalNatural <= availableWidth) {
    // All columns fit at natural width — distribute remaining space
    const extra = availableWidth - totalNatural;
    const perCol = extra / numCols;
    return maxWidths.map(w => w + perCol);
  }

  // Columns overflow — scale down proportionally
  return maxWidths.map(w => (w / totalNatural) * availableWidth);
}
```

### Measuring headings

Headings are single-line measurements. A heading always fits on one line (if the text is too long, it shrinks or wraps — but for Swiss typography, we enforce single-line headings and truncate if necessary).

```typescript
function measureHeadingBlock(
  block: HeadingBlock,
  pageWidth: number
): BlockMeasurement {
  const font = FONTS.heading[`h${block.level}`];
  const lineHeight = HEADING_LINE_HEIGHTS[block.level];
  const spacingBefore = HEADING_SPACING_BEFORE[block.level];
  const spacingAfter = HEADING_SPACING_AFTER[block.level];

  const prepared = getOrCreatePrepared(block.text, font);
  const { lineCount } = layout(prepared, pageWidth, lineHeight);

  return {
    blockId: block.id,
    heightPx: spacingBefore + (lineCount * lineHeight) + spacingAfter,
    lineCount,
    minHeightPx: spacingBefore + lineHeight, // heading + its spacing
  };
}
```

---

## Pagination Engine

### The problem

The pagination engine must place content blocks onto fixed-size pages. Each block has a measured height. Blocks cannot overlap. Some blocks can be split across page boundaries (prose, code, tables), while others cannot (headings, images, horizontal rules). The engine must respect:

1. **Page capacity.** Each page has a fixed content area height (page height minus margins).
2. **Orphan/widow prevention.** A heading must not appear at the bottom of a page without at least one paragraph of content below it. The last two lines of a paragraph must not appear alone at the top of a page.
3. **Block split constraints.** A split block must leave at least `minHeightPx` on both the source and destination pages.
4. **Explicit page breaks.** A `PageBreakBlock` forces a new page regardless of remaining space.

### Algorithm

The pagination algorithm is a single-pass greedy flow. It processes blocks in document order, placing each block on the current page if it fits, or moving to a new page if it doesn't.

```typescript
// src/pagination/paginate.ts

interface PaginationConfig {
  pageHeightPx: number;       // content area height (page minus margins)
  pageWidthPx: number;        // content area width
  topMarginPx: number;        // top margin for first page
}

interface PaginationResult {
  pages: Page[];
  totalPageCount: number;
}

function paginate(
  blocks: ContentBlock[],
  measurements: Map<string, BlockMeasurement>,
  config: PaginationConfig
): PaginationResult {
  const pages: Page[] = [];
  let currentPage = createPage(1, config.pageHeightPx);
  let cursorY = config.topMarginPx;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const measurement = measurements.get(block.id)!;

    // ── Explicit page break ──────────────────────────────
    if (block.type === 'page-break') {
      pages.push(currentPage);
      currentPage = createPage(pages.length + 1, config.pageHeightPx);
      cursorY = 0;
      continue;
    }

    // ── Horizontal rule: small, always fits ───────────────
    if (block.type === 'horizontal-rule') {
      const ruleHeight = 12; // 2 baselines
      if (cursorY + ruleHeight > config.pageHeightPx) {
        pages.push(currentPage);
        currentPage = createPage(pages.length + 1, config.pageHeightPx);
        cursorY = 0;
      }
      currentPage.blocks.push({
        block,
        yOffset: cursorY,
        heightPx: ruleHeight,
        isSplit: false,
        splitIndex: 0,
        splitTotal: 1,
      });
      cursorY += ruleHeight;
      continue;
    }

    // ── Check orphan rule: heading must not be last on page ──
    if (block.type === 'heading') {
      const nextBlock = blocks[i + 1];
      if (nextBlock) {
        const nextMeasurement = measurements.get(nextBlock.id);
        const combinedHeight = measurement.heightPx +
          (nextMeasurement?.minHeightPx ?? 0);

        if (cursorY + combinedHeight > config.pageHeightPx) {
          // Move heading to next page
          pages.push(currentPage);
          currentPage = createPage(pages.length + 1, config.pageHeightPx);
          cursorY = 0;
        }
      }
    }

    // ── Try to place block on current page ─────────────────
    const remainingHeight = config.pageHeightPx - cursorY;

    if (measurement.heightPx <= remainingHeight) {
      // Block fits entirely
      currentPage.blocks.push({
        block,
        yOffset: cursorY,
        heightPx: measurement.heightPx,
        isSplit: false,
        splitIndex: 0,
        splitTotal: 1,
      });
      cursorY += measurement.heightPx;
      continue;
    }

    // ── Block doesn't fit: can we split it? ────────────────
    if (canSplit(block) && remainingHeight >= measurement.minHeightPx) {
      // Split: put what fits on this page, continue on next
      const splitHeight = remainingHeight;
      const splitLineCount = estimateLinesForHeight(splitHeight, block, measurement);

      currentPage.blocks.push({
        block,
        yOffset: cursorY,
        heightPx: splitHeight,
        isSplit: true,
        splitIndex: 0,
        splitTotal: 2, // might become 3+ if block is very tall
      });

      pages.push(currentPage);

      // Remaining content goes to new page
      currentPage = createPage(pages.length + 1, config.pageHeightPx);
      cursorY = 0;

      const remainingBlockHeight = measurement.heightPx - splitHeight;
      currentPage.blocks.push({
        block,
        yOffset: 0,
        heightPx: remainingBlockHeight,
        isSplit: true,
        splitIndex: 1,
        splitTotal: 2,
      });
      cursorY += remainingBlockHeight;
      continue;
    }

    // ── Can't split or not enough room for minimum ──────────
    // Move entire block to next page
    pages.push(currentPage);
    currentPage = createPage(pages.length + 1, config.pageHeightPx);
    cursorY = 0;

    currentPage.blocks.push({
      block,
      yOffset: 0,
      heightPx: measurement.heightPx,
      isSplit: false,
      splitIndex: 0,
      splitTotal: 1,
    });
    cursorY += measurement.heightPx;
  }

  // Don't forget the last page
  if (currentPage.blocks.length > 0) {
    pages.push(currentPage);
  }

  return { pages, totalPageCount: pages.length };
}

function canSplit(block: ContentBlock): boolean {
  // Headings, images, and horizontal rules cannot be split
  return block.type !== 'heading'
    && block.type !== 'image'
    && block.type !== 'horizontal-rule'
    && block.type !== 'page-break';
}

function createPage(pageNumber: number, heightPx: number): Page {
  return { pageNumber, blocks: [], remainingHeightPx: heightPx };
}
```

### Splitting prose and code blocks

When a prose or code block is split, the pagination engine needs to know which lines go on each page. This is where `layoutWithLines()` or `walkLineRanges()` becomes essential:

```typescript
function computeSplitLines(
  block: ProseBlock | CodeBlock,
  splitHeightPx: number,
  pageWidth: number
): { firstPageLineCount: number; totalLineCount: number } {
  const font = block.type === 'code'
    ? FONTS.code.regular
    : FONTS.body.regular;

  const lineHeight = block.type === 'code'
    ? CODE_LINE_HEIGHT
    : BODY_LINE_HEIGHT;

  const contentWidth = block.type === 'code'
    ? pageWidth - CODE_PADDING.left - CODE_PADDING.right
    : pageWidth - PROSE_PADDING.left - PROSE_PADDING.right;

  // For code blocks, use pre-wrap
  const prepared = block.type === 'code'
    ? prepareWithSegments((block as CodeBlock).text, font, { whiteSpace: 'pre-wrap' })
    : prepareWithSegments(extractInlineText((block as ProseBlock).inlineContent), font);

  const { lineCount } = layout(prepared, contentWidth, lineHeight);
  const availableLines = Math.floor(splitHeightPx / lineHeight);

  return {
    firstPageLineCount: Math.max(1, availableLines),
    totalLineCount: lineCount,
  };
}
```

---

## React Components

### Component hierarchy

```
<Document>
  ├── <Page pageNumber={1}>
  │     ├── <Heading level={1} text="Book OCR Project Report" />
  │     ├── <ProseBlock inlineContent={[...]} />
  │     ├── <CalloutBlock variant="summary">
  │     │     ├── <ListBlock items={[...]} />
  │     │     └── <ProseBlock inlineContent={[...]} />
  │     ├── <Heading level={2} text="The problem the project solves" />
  │     ├── <ProseBlock inlineContent={[...]} />
  │     ├── <TableBlock columns={[...]} rows={[...]} />
  │     └── <CodeBlock language="common-lisp" text="..." />
  ├── <Page pageNumber={2}>
  │     └── ... (continuation of split code block, more blocks)
  └── ...
```

### Top-level Document component

The `Document` component orchestrates the full pipeline: parse → measure → paginate → render.

```tsx
// src/components/Document.tsx

import React, { useMemo } from 'react';
import { parseMarkdown } from '../input/parse-markdown';
import { mdastToBlocks } from '../input/mdast-to-blocks';
import { measureBlock } from '../measurement/measure';
import { paginate } from '../pagination/paginate';
import { Page } from './Page';
import { THEME_TOKENS } from '../theme/tokens';

interface DocumentProps {
  markdown: string;
  pageWidth?: number;   // mm, default 210 (A4)
  pageHeight?: number;  // mm, default 297 (A4)
}

export function Document({
  markdown,
  pageWidth = 210,
  pageHeight = 297,
}: DocumentProps) {
  const { pages, blocks } = useMemo(() => {
    // Step 1: Parse Markdown
    const mdast = parseMarkdown(markdown);

    // Step 2: Convert to content model
    const blocks = mdastToBlocks(mdast);

    // Step 3: Measure all blocks
    const pageWidthPx = mmToPx(pageWidth - 45); // minus margins
    const measurements = new Map<string, BlockMeasurement>();
    for (const block of blocks) {
      measurements.set(block.id, measureBlock(block, pageWidthPx));
    }

    // Step 4: Paginate
    const config = {
      pageHeightPx: mmToPx(pageHeight - 45), // minus margins
      pageWidthPx,
      topMarginPx: mmToPx(25),
    };
    const result = paginate(blocks, measurements, config);

    return { pages: result.pages, blocks };
  }, [markdown, pageWidth, pageHeight]);

  return (
    <div className="document" style={THEME_TOKENS.rootStyles}>
      {pages.map((page) => (
        <Page
          key={page.pageNumber}
          page={page}
          widthPx={mmToPx(pageWidth)}
          heightPx={mmToPx(pageHeight)}
        />
      ))}
    </div>
  );
}

function mmToPx(mm: number): number {
  // 1mm = 3.7795px at 96dpi (CSS reference pixel)
  return Math.round(mm * 3.7795);
}
```

### Page component

Each page is a fixed-size container with absolute positioning for its blocks.

```tsx
// src/components/Page.tsx

export function Page({ page, widthPx, heightPx }: PageProps) {
  return (
    <div
      className="page"
      style={{
        width: widthPx,
        height: heightPx,
        position: 'relative',
        overflow: 'hidden',
        background: 'white',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        marginBottom: '20px',
        // Swiss typography: generous margins
        padding: '25mm 20mm 20mm 25mm',
        boxSizing: 'border-box',
      }}
    >
      {page.blocks.map((pb, idx) => (
        <BlockRenderer
          key={`${pb.block.id}-${pb.splitIndex}`}
          positionedBlock={pb}
        />
      ))}
      <PageNumber number={page.pageNumber} />
    </div>
  );
}
```

### BlockRenderer: dispatching to typed components

```tsx
// src/components/BlockRenderer.tsx

function BlockRenderer({ positionedBlock: pb }: { positionedBlock: PositionedBlock }) {
  const style: React.CSSProperties = {
    position: 'absolute',
    top: pb.yOffset,
    left: 0,
    right: 0,
    height: pb.heightPx,
    overflow: 'hidden',
  };

  // If this is a split continuation, clip to show only the remaining lines
  if (pb.isSplit && pb.splitIndex > 0) {
    style.borderTop = '1px solid #e0e0e0';
    style.paddingTop = 6;
  }

  switch (pb.block.type) {
    case 'heading':
      return <Heading block={pb.block} style={style} />;
    case 'prose':
      return <ProseBlockComponent block={pb.block} style={style}
                splitInfo={pb.isSplit ? { index: pb.splitIndex, total: pb.splitTotal } : undefined} />;
    case 'code':
      return <CodeBlockComponent block={pb.block} style={style}
                splitInfo={pb.isSplit ? { index: pb.splitIndex, total: pb.splitTotal } : undefined} />;
    case 'table':
      return <TableBlockComponent block={pb.block} style={style} />;
    case 'callout':
      return <CalloutBlockComponent block={pb.block} style={style} />;
    case 'list':
      return <ListBlockComponent block={pb.block} style={style} />;
    case 'image':
      return <ImageBlockComponent block={pb.block} style={style} />;
    case 'horizontal-rule':
      return <HorizontalRule style={style} />;
    default:
      return null;
  }
}
```

### Heading component

```tsx
// src/components/Heading.tsx

export function Heading({ block, style }: HeadingProps) {
  const config = HEADING_CONFIGS[block.level];

  return (
    <div style={{
      ...style,
      fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
      fontSize: config.fontSize,
      fontWeight: config.fontWeight,
      lineHeight: `${config.lineHeight}px`,
      letterSpacing: config.letterSpacing,
      color: '#1a1a1a',
      marginTop: `${config.spacingBefore}px`,
      marginBottom: `${config.spacingAfter}px`,
      // Swiss typography: headings are left-aligned, no underline
      textAlign: 'left',
    }}>
      {block.text}
    </div>
  );
}

const HEADING_CONFIGS = {
  1: { fontSize: 28, fontWeight: 700, lineHeight: 36, letterSpacing: '-0.02em',
       spacingBefore: 0, spacingAfter: 24 },
  2: { fontSize: 22, fontWeight: 700, lineHeight: 28, letterSpacing: '-0.01em',
       spacingBefore: 36, spacingAfter: 16 },
  3: { fontSize: 17, fontWeight: 600, lineHeight: 24, letterSpacing: '0em',
       spacingBefore: 24, spacingAfter: 12 },
  4: { fontSize: 14, fontWeight: 500, lineHeight: 20, letterSpacing: '0.01em',
       spacingBefore: 18, spacingAfter: 8 },
};
```

### CodeBlock component

```tsx
// src/components/CodeBlock.tsx

export function CodeBlockComponent({ block, style, splitInfo }: CodeBlockProps) {
  const lines = block.text.split('\n');

  return (
    <div style={{
      ...style,
      fontFamily: "'JetBrains Mono', Menlo, monospace",
      fontSize: '9px',
      lineHeight: `${CODE_LINE_HEIGHT}px`,
      backgroundColor: '#fafafa',
      borderLeft: '3px solid #333',
      padding: `12px 18px`,
      // Swiss typography: code blocks have a strong left border, no rounded corners
      borderRadius: 0,
    }}>
      {lines.map((line, idx) => (
        <div key={idx} className="code-line">
          {/* Line numbers for long code blocks */}
          <span className="line-number" style={{
            display: 'inline-block',
            width: '32px',
            textAlign: 'right',
            paddingRight: '12px',
            color: '#999',
            userSelect: 'none',
          }}>
            {idx + 1}
          </span>
          <span className="line-content">{line || '\u00A0'}</span>
        </div>
      ))}
    </div>
  );
}

const CODE_LINE_HEIGHT = 14; // px
```

### TableBlock component

```tsx
// src/components/TableBlock.tsx

export function TableBlockComponent({ block, style }: TableBlockProps) {
  // Column widths are computed during measurement and passed through context
  const colWidths = useColumnWidths(block.id);

  return (
    <div style={{ ...style, overflow: 'hidden' }}>
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        fontFamily: "'Newsreader', Georgia, serif",
        fontSize: '9.5px',
        lineHeight: '14px',
      }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #333' }}>
            {block.columns.map((col, i) => (
              <th key={i} style={{
                textAlign: col.align,
                padding: '8px 6px',
                fontWeight: 700,
                fontFamily: "'Inter', sans-serif",
                fontSize: '9px',
                letterSpacing: '0.02em',
                textTransform: 'uppercase',
              }}>
                {/* header content */}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIdx) => (
            <tr key={rowIdx} style={{
              borderBottom: rowIdx < block.rows.length - 1
                ? '1px solid #e0e0e0' : 'none',
            }}>
              {row.cells.map((cell, cellIdx) => (
                <td key={cellIdx} style={{
                  textAlign: block.columns[cellIdx]?.align ?? 'left',
                  padding: '6px',
                  verticalAlign: 'top',
                }}>
                  <InlineContentRenderer content={cell.inlineContent} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### CalloutBlock component

```tsx
// src/components/CalloutBlock.tsx

const CALLOUT_VARIANTS = {
  note:    { borderColor: '#2563eb', label: 'Note',     bgColor: '#f0f4ff' },
  warning: { borderColor: '#dc2626', label: 'Warning',  bgColor: '#fef2f2' },
  summary: { borderColor: '#059669', label: 'Summary',  bgColor: '#f0fdf4' },
  quote:   { borderColor: '#333',    label: '',         bgColor: '#fafafa' },
  default: { borderColor: '#333',    label: '',         bgColor: '#fafafa' },
};

export function CalloutBlockComponent({ block, style }: CalloutBlockProps) {
  const variant = CALLOUT_VARIANTS[block.variant];

  return (
    <div style={{
      ...style,
      borderLeft: `3px solid ${variant.borderColor}`,
      backgroundColor: variant.bgColor,
      padding: '12px 18px',
      marginLeft: '18px',
    }}>
      {variant.label && (
        <div style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: '8px',
          fontWeight: 600,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          color: variant.borderColor,
          marginBottom: '6px',
        }}>
          {variant.label}
        </div>
      )}
      {/* Recursively render child blocks */}
      {block.children.map((child, idx) => (
        <BlockRenderer key={child.id} positionedBlock={{
          block: child,
          yOffset: 0,
          heightPx: 0, // computed by parent
          isSplit: false,
          splitIndex: 0,
          splitTotal: 1,
        }} />
      ))}
    </div>
  );
}
```

---

## React Hooks

### useMeasureDocument

This hook encapsulates the measurement pipeline. It memoizes prepared handles and returns measurements for all blocks.

```typescript
// src/hooks/useMeasureDocument.ts

import { useMemo } from 'react';
import { parseMarkdown } from '../input/parse-markdown';
import { mdastToBlocks } from '../input/mdast-to-blocks';
import { measureBlock } from '../measurement/measure';
import type { ContentBlock, BlockMeasurement } from '../input/content-model';

interface MeasureResult {
  blocks: ContentBlock[];
  measurements: Map<string, BlockMeasurement>;
}

export function useMeasureDocument(
  markdown: string,
  pageWidthPx: number
): MeasureResult {
  return useMemo(() => {
    const mdast = parseMarkdown(markdown);
    const blocks = mdastToBlocks(mdast);

    const measurements = new Map<string, BlockMeasurement>();
    for (const block of blocks) {
      measurements.set(block.id, measureBlock(block, pageWidthPx));
    }

    return { blocks, measurements };
  }, [markdown, pageWidthPx]);
}
```

### usePagination

This hook takes measured blocks and produces paginated output.

```typescript
// src/hooks/usePagination.ts

import { useMemo } from 'react';
import { paginate, type PaginationConfig, type Page } from '../pagination/paginate';
import type { ContentBlock, BlockMeasurement } from '../input/content-model';

export function usePagination(
  blocks: ContentBlock[],
  measurements: Map<string, BlockMeasurement>,
  config: PaginationConfig
): Page[] {
  return useMemo(() => {
    const result = paginate(blocks, measurements, config);
    return result.pages;
  }, [blocks, measurements, config]);
}
```

---

## CSS and Print Styles

### Screen CSS

The screen stylesheet defines the page containers and base typography:

```css
/* src/theme/fonts.css */

@font-face {
  font-family: 'Newsreader';
  src: url('/fonts/Newsreader-Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
}

@font-face {
  font-family: 'Newsreader';
  src: url('/fonts/Newsreader-Bold.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
}

@font-face {
  font-family: 'Newsreader';
  src: url('/fonts/Newsreader-Italic.woff2') format('woff2');
  font-weight: 400;
  font-style: italic;
}

/* Inter faces */
@font-face {
  font-family: 'Inter';
  src: url('/fonts/Inter-Regular.woff2') format('woff2');
  font-weight: 400;
}

@font-face {
  font-family: 'Inter';
  src: url('/fonts/Inter-Medium.woff2') format('woff2');
  font-weight: 500;
}

@font-face {
  font-family: 'Inter';
  src: url('/fonts/Inter-SemiBold.woff2') format('woff2');
  font-weight: 600;
}

@font-face {
  font-family: 'Inter';
  src: url('/fonts/Inter-Bold.woff2') format('woff2');
  font-weight: 700;
}

/* JetBrains Mono */
@font-face {
  font-family: 'JetBrains Mono';
  src: url('/fonts/JetBrainsMono-Regular.woff2') format('woff2');
  font-weight: 400;
}

@font-face {
  font-family: 'JetBrains Mono';
  src: url('/fonts/JetBrainsMono-Bold.woff2') format('woff2');
  font-weight: 700;
}
```

### Print CSS

The print stylesheet maps each `.page` div to a physical paper page:

```css
/* src/theme/print.css */

@media print {
  /* Reset all screen styles */
  * {
    box-shadow: none !important;
  }

  body {
    margin: 0;
    padding: 0;
    background: white;
  }

  .document {
    display: block;
  }

  .page {
    width: 210mm !important;
    height: 297mm !important;
    padding: 25mm 20mm 20mm 25mm !important;
    margin: 0 !important;
    box-shadow: none !important;
    page-break-after: always;
    page-break-inside: avoid;
    position: relative;
  }

  .page:last-child {
    page-break-after: auto;
  }

  /* Ensure code blocks don't break across pages */
  .code-block {
    page-break-inside: avoid;
  }

  /* Tables try not to break, but allow if necessary */
  .table-block {
    page-break-inside: auto;
  }

  .table-block thead {
    display: table-header-group; /* repeat header on page break */
  }

  /* Page numbers in footer area */
  .page-number {
    position: absolute;
    bottom: 15mm;
    right: 20mm;
    font-family: 'Inter', sans-serif;
    font-size: 8pt;
    color: #666;
  }

  /* Remove interactive elements in print */
  a {
    color: inherit;
    text-decoration: none;
  }

  a[href]::after {
    content: " (" attr(href) ")";
    font-size: 8pt;
    color: #666;
  }
}

@page {
  size: A4;
  margin: 0;  /* margins are handled by .page padding */
}
```

---

## Phased Implementation Plan

### Phase 1: Minimal viable rendering (Week 1)

**Goal:** Render a Markdown document as paginated Swiss-typography HTML in the browser.

**Scope:**
- Input layer: `remark` pipeline, content model types, MDAST → blocks converter
- Measurement layer: `measureProseBlock`, `measureHeadingBlock` (basic path, no rich-inline yet)
- Pagination engine: basic greedy flow, no splitting
- Components: `Document`, `Page`, `Heading`, `ProseBlock` (plain text only)
- CSS: base fonts, page containers

**Files to create:**
1. `src/input/content-model.ts` — all type definitions
2. `src/input/parse-markdown.ts` — remark config
3. `src/input/mdast-to-blocks.ts` — converter (headings + paragraphs only)
4. `src/measurement/fonts.ts` — font constants
5. `src/measurement/cache.ts` — prepared handle cache
6. `src/measurement/measure-prose.ts` — simple `prepare` + `layout`
7. `src/measurement/measure.ts` — `measureBlock` dispatcher
8. `src/pagination/paginate.ts` — basic no-split pagination
9. `src/pagination/page-model.ts` — page types
10. `src/components/Document.tsx` — top-level component
11. `src/components/Page.tsx` — page container
12. `src/components/Heading.tsx` — heading renderer
13. `src/components/ProseBlock.tsx` — paragraph renderer
14. `src/theme/fonts.css` — @font-face declarations
15. `src/theme/tokens.ts` — design tokens

**Validation:** Render the first 5 sections of the Book OCR report as paginated HTML.

**Estimated effort:** 3–4 days for an intern familiar with TypeScript and React.

### Phase 2: Rich inline content and code blocks (Week 2)

**Goal:** Support inline formatting (bold, italic, code, links) and fenced code blocks.

**Scope:**
- Measurement: rich-inline integration for prose blocks
- Measurement: code block measurement with `pre-wrap`
- Components: `CodeBlock`, `InlineContentRenderer`
- Input: inline content conversion (`convertInline`)

**Files to add/modify:**
1. `src/measurement/measure-prose.ts` — replace simple `prepare` with `prepareRichInline`
2. `src/measurement/measure-code.ts` — new file
3. `src/components/CodeBlock.tsx` — new file
4. `src/components/InlineContent.tsx` — new file (renders `InlineContent[]`)
5. `src/input/mdast-to-blocks.ts` — add `convertInline` function

**Validation:** Render sections 6–10 of the Book OCR report (which contain code blocks and inline code).

**Estimated effort:** 2–3 days.

### Phase 3: Tables and callouts (Week 3)

**Goal:** Support Markdown tables and blockquote callouts.

**Scope:**
- Measurement: table column width computation and row measurement
- Measurement: callout block measurement (nested blocks)
- Components: `TableBlock`, `CalloutBlock`
- Input: table and blockquote conversion

**Files to add/modify:**
1. `src/measurement/measure-table.ts` — new file
2. `src/components/TableBlock.tsx` — new file
3. `src/components/CalloutBlock.tsx` — new file
4. `src/input/mdast-to-blocks.ts` — add table + blockquote converters

**Validation:** Render the full Book OCR report (which has tables in sections 1, 10, 12, 16, and callouts in the summary block).

**Estimated effort:** 3–4 days.

### Phase 4: Block splitting and print output (Week 4)

**Goal:** Support blocks that split across page boundaries and generate clean PDF output.

**Scope:**
- Pagination: block splitting logic (prose, code, tables)
- Pagination: orphan/widow prevention
- CSS: print stylesheet
- Component: split rendering (clipping, continuation indicators)

**Files to add/modify:**
1. `src/pagination/paginate.ts` — add splitting logic
2. `src/pagination/constraints.ts` — new file (orphan/widow rules)
3. `src/components/BlockRenderer.tsx` — handle split blocks
4. `src/theme/print.css` — new file
5. `src/components/PageNumber.tsx` — new file

**Validation:** Print the full Book OCR report to PDF via the browser. Verify no orphans, no widows, no overlapping blocks.

**Estimated effort:** 3–4 days.

### Phase 5: Polish and advanced features (Week 5+)

**Goal:** Add table of contents, running headers/footers, image blocks, and theme customization.

**Scope:**
- Table of contents page generation (measured with Pretext, of course)
- Running headers (section title) and footers (page number)
- Image/diagram blocks with caption measurement
- Theme CSS variables for customization
- Optional: dark mode, alternate page sizes (US Letter)

---

## Testing Strategy

### Unit tests

Every layer has unit tests that run without a browser:

1. **Content model tests.** Given sample MDAST nodes, verify the converter produces correct typed blocks.
2. **Measurement tests.** Given known text and font, verify Pretext measurements match expected values (within tolerance).
3. **Pagination tests.** Given a sequence of block heights and a page height, verify the algorithm produces correct page breaks.

```typescript
// Example: pagination test
describe('paginate', () => {
  it('places blocks that fit on a single page', () => {
    const blocks = [
      makeHeading('Title', { heightPx: 60 }),
      makeProse('Lorem ipsum...', { heightPx: 120 }),
    ];
    const measurements = makeMeasurements(blocks);
    const result = paginate(blocks, measurements, {
      pageHeightPx: 800,
      pageWidthPx: 600,
      topMarginPx: 0,
    });
    expect(result.totalPageCount).toBe(1);
    expect(result.pages[0].blocks).toHaveLength(2);
  });

  it('splits prose blocks across pages', () => {
    const blocks = [
      makeHeading('Title', { heightPx: 60 }),
      makeProse('Very long...', { heightPx: 1000, minHeightPx: 32 }),
    ];
    const measurements = makeMeasurements(blocks);
    const result = paginate(blocks, measurements, {
      pageHeightPx: 800,
      pageWidthPx: 600,
      topMarginPx: 0,
    });
    expect(result.totalPageCount).toBe(2);
    expect(result.pages[0].blocks[1].isSplit).toBe(true);
    expect(result.pages[0].blocks[1].splitIndex).toBe(0);
    expect(result.pages[1].blocks[0].splitIndex).toBe(1);
  });

  it('prevents heading orphans', () => {
    // Fill page to leave room for heading but not heading + paragraph
    const blocks = [
      makeProse('Filler', { heightPx: 700 }),
      makeHeading('Orphan', { heightPx: 60 }),
      makeProse('Content', { heightPx: 120, minHeightPx: 32 }),
    ];
    const measurements = makeMeasurements(blocks);
    const result = paginate(blocks, measurements, {
      pageHeightPx: 800,
      pageWidthPx: 600,
      topMarginPx: 0,
    });
    // Heading should move to page 2, not sit alone at bottom of page 1
    expect(result.pages[0].blocks).toHaveLength(1);
    expect(result.pages[1].blocks[0].block.type).toBe('heading');
  });
});
```

### Visual regression tests

Use Playwright to screenshot each page and compare against approved baselines:

```typescript
// Example: visual regression
describe('Book OCR report rendering', () => {
  it('renders page 1 correctly', async ({ page }) => {
    await page.goto('http://localhost:3000?doc=book-ocr-report');
    await page.waitForSelector('.page');

    const page1 = page.locator('.page').first();
    expect(await page1.screenshot()).toMatchSnapshot('page-1.png');
  });
});
```

### Integration test: full pipeline

An end-to-end test that takes the Book OCR report Markdown, runs the full pipeline, and verifies:

1. The output has the expected number of pages.
2. No page exceeds its height limit.
3. No blocks overlap (check yOffset + heightPx ≤ next block's yOffset).
4. Page numbers are sequential.

---

## Risks, Alternatives, and Open Questions

### Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Pretext measurement mismatch with CSS rendering.** Pretext uses Canvas `measureText()` which may not perfectly match the browser's CSS text layout for all fonts. | Medium — could cause blocks to overflow or underflow their measured bounds. | Validate Pretext measurements against DOM ground truth for the chosen font stack. Add a tolerance (±2px) to block height calculations. |
| **Rich-inline complexity.** The `@chenglou/pretext/rich-inline` helper is intentionally narrow and may not cover all inline formatting cases (e.g., nested bold+italic+code). | Medium — some inline combinations may not measure correctly. | Start with a subset of inline formatting (text, bold, italic, code, link). Extend only after validating the subset works. |
| **Block splitting accuracy.** Splitting a prose block at a page boundary requires knowing exactly which lines fit. A slight measurement error could cause a line to be cut off. | High — visible rendering artifact. | Add a safety margin of 1 line height when computing split points. Test extensively with the target document. |
| **Print CSS browser differences.** `@media print` behavior varies between Chrome, Firefox, and Safari. | Low — target Chrome for print testing. | Document the target browser. Provide a "save as PDF" workflow that uses the browser's built-in PDF printer. |
| **Font loading timing.** Pretext measurement requires fonts to be loaded. If `prepare()` runs before fonts are ready, measurements will be wrong. | Medium — stale measurements. | Use `document.fonts.ready` promise before running the measurement pipeline. |

### Alternatives considered

1. **CSS-only layout (no Pretext).** Let the browser handle all text measurement and layout. Use CSS columns, flexbox, and `break-inside: avoid` for pagination.
   - **Why not:** No deterministic control over page breaks. Can't measure block heights before rendering. Can't implement orphan/widow prevention. Browser reflow is the exact problem Pretext solves.

2. **Puppeteer/Playwright server-side PDF.** Render HTML with Puppeteer and generate PDF on the server.
   - **Why not:** Adds server infrastructure. The goal is HTML-first, print-perfect. Server-side PDF can be a future addition, but shouldn't be the primary path.

3. **WeasyPrint (Python).** Use WeasyPrint for CSS-to-PDF rendering.
   - **Why not:** Introduces a Python dependency. Doesn't give fine-grained control over text measurement. The React + Pretext approach gives more control and is testable in the browser.

4. **React-pdf.** Use `@react-pdf/renderer` for PDF generation.
   - **Why not:** React-pdf has its own layout engine that doesn't use Pretext. It also produces PDF directly, not HTML. The goal is HTML that also prints well.

5. **Full CSS Paged Media.** Use CSS Paged Media (`@page`, `page-break-*`) for pagination.
   - **Why not:** Browser support for CSS Paged Media is limited. Chrome doesn't support named page floats or footnotes. The Pretext approach gives deterministic pagination that works in all browsers.

### Open questions

1. **How should Mermaid diagrams be handled?** Mermaid renders SVG diagrams. The measurement layer needs to know the SVG's dimensions. Options: (a) pre-render Mermaid to SVG and measure the SVG element, (b) treat diagrams as image blocks with known dimensions, (c) render Mermaid in a separate pass and capture dimensions.

2. **Should the system support dark mode?** Swiss typography is inherently print-oriented (white background, black text). Dark mode would require a different color palette and potentially different spacing. This is a Phase 5 concern.

3. **How should cross-references work?** The Book OCR report references section numbers and figure numbers. Should the content model include cross-reference resolution, or should that be handled in the Markdown source?

4. **What about footnotes?** The current content model doesn't include footnotes. Swiss typography places footnotes at the bottom of the page (not at the end of the document). This requires the pagination engine to reserve space for footnotes.

5. **Should the system generate a table of contents?** A TOC requires knowing all heading texts and their page numbers. This is a two-pass operation: paginate first, then insert the TOC page(s) and re-paginate. Alternatively, reserve the first page(s) for the TOC and fill them after pagination.

---

## References

### Pretext library documentation (saved in `sources/`)

| File | Source | Content |
|------|--------|---------|
| `sources/01-pretext-homepage.md` | pretextjs.dev | Overview, features, quick start |
| `sources/02-pretext-library-page.md` | pretextjs.dev/pretext-library | Detailed library description, features, use cases |
| `sources/03-how-pretext-works.md` | pretext.cool | `prepare()` and `layout()` explained, internals, performance |
| `sources/04-api-reference-deepwiki.md` | deepwiki.com | Function signatures, type definitions, cache management |
| `sources/05-pretext-deepwiki-overview.md` | deepwiki.com | Architecture overview, execution flow, use cases |
| `sources/06-github-readme.md` | github.com/chenglou/pretext | Complete README with API glossary, rich-inline docs, caveats |
| `sources/07-pretext-install-usage.md` | pretextjs.dev/blog | Installation, configuration, usage examples |
| `sources/08-getting-started.md` | learn-pretext.com | Step-by-step tutorial (came back empty) |

### Example report

- `~/code/wesen/go-go-golems/go-go-parc/Projects/2026/05/26/ARTICLE - Book OCR Project Report - Structured Workflow Runtime and Manual PDF Repair.md` — the target document for validation

### Key Pretext API summary

```typescript
// Core measurement (fast, DOM-free)
import { prepare, layout } from '@chenglou/pretext';

const prepared = prepare(text, '16px Inter');
const { height, lineCount } = layout(prepared, 400, 24);

// Rich inline (mixed fonts, chips, atomic items)
import {
  prepareRichInline,
  measureRichInlineStats,
  walkRichInlineLineRanges,
  materializeRichInlineLineRange,
} from '@chenglou/pretext/rich-inline';

const prepared = prepareRichInline([
  { text: 'normal ', font: '16px Inter' },
  { text: 'code', font: '14px JetBrains Mono', break: 'never', extraWidth: 8 },
]);

const stats = measureRichInlineStats(prepared, 400);

// Manual line layout (variable widths, obstacle avoidance)
import {
  prepareWithSegments,
  layoutWithLines,
  layoutNextLine,
  walkLineRanges,
  measureLineStats,
  measureNaturalWidth,
} from '@chenglou/pretext';

const prepared = prepareWithSegments(text, '16px Georgia');
const { lines } = layoutWithLines(prepared, 400, 24);

// Cache management
import { clearCache, setLocale } from '@chenglou/pretext';
```

### Swiss typography references

- Müller-Brockmann, Josef. *Grid Systems in Graphic Design.* 1981.
- Ruder, Emil. *Typography: A Manual of Design.* 1967.
- Bringhurst, Robert. *The Elements of Typographic Style.* 2004.

---

