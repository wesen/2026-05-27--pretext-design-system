---
title: Two-Column Grid Layout and Semantic Design System
doc_type: design-doc
status: active
intent: long-term
topics:
  - pretext
  - react
  - typescript
  - print-layout
  - swiss-typography
  - design-system
  - grid
ticket: PRETEXT-2COL-LAYOUT-001
---

# Two-Column Grid Layout and Semantic Design System

## Executive Summary

This document specifies the evolution of the Pretext Print Layout system from a single-column layout to a **two-column grid layout with a semantic design system**. The system introduces three new concepts that work together:

1. **A semantic grid system** — a CSS custom-property–driven grid with named regions (full, column-left, column-right, gutter) that React components address by name, not by pixel offsets. Every block declares its grid placement semantically.

2. **Two-column body layout** — H1 and H2 headings span both columns. H3+ headings, prose, lists, tables, and callouts render within a single column. Code blocks that exceed the column width automatically promote to full-width (spanning both columns).

3. **Semantic design tokens** — all spacing, sizing, and layout decisions are expressed as CSS custom properties derived from a baseline grid, so that "add 2 baselines of space" is a single token reference, not a pixel calculation scattered through components.

The system builds on the existing Phase 1 implementation in `pretext-print-layout/` (see parent ticket PRETEXT-PRINT-LAYOUT-001). The input layer, content model, and Pretext measurement layer remain unchanged. The changes are concentrated in the theme system, the pagination engine, and the React components.

---

## Problem Statement

### The single-column limitation

The current Phase 1 implementation renders all content in a single column. For dense technical reports like the Book OCR Project Report (~8000 words, 23 sections, ~48KB of Markdown), a single column produces pages that are text-heavy with short line lengths and excessive vertical scrolling. The reader's eye must travel a long vertical distance to consume related content that could sit side by side.

Swiss International Typographic Style solves this problem with **multi-column grids**. Josef Müller-Brockmann's grid systems use 2, 3, or more columns to create visual rhythm, group related content, and increase information density without sacrificing readability. A two-column layout for body text (H3+, prose, lists, tables) with full-width headings (H1, H2) and full-width code blocks is the natural next step for this system.

### The scattered-spacing problem

The current implementation uses ad-hoc pixel values for spacing in each component. A heading has `spacingBefore: 20`, a prose block has `marginBottom: 12`, a code block has `padding: '12px 18px'`. These values are not derived from a common unit. They don't snap to a baseline grid. Changing the overall spacing rhythm requires editing every component individually.

A semantic design system solves this by deriving all spacing from a single unit (the baseline) and expressing layout intentions as named tokens: `--space-after-heading`, `--space-between-paragraphs`, `--gutter-width`. Components reference these tokens; changing the token changes the entire system.

### The width-sensing problem

Code blocks in the Book OCR report contain Common Lisp definitions, file paths, and shell commands. Some fit comfortably in a half-column width (~260px). Others (like long `def-template-presentation-style` forms) need the full page width to avoid excessive wrapping. The system must measure each code block's natural width and decide: does this fit in one column, or does it need both?

---

## The Grid Concept

### What is a grid?

A grid is a mathematical structure that divides the page into regular intervals. In Swiss typography, the grid is the invisible skeleton that holds every element in its place. The grid is not a suggestion — it is a rule. Every element starts and ends on a grid line.

For this system, the grid has:

- **Vertical grid lines** that define column boundaries.
- **Horizontal grid lines** defined by the **baseline grid** — a regular vertical rhythm of equally spaced lines that every text line snaps to.
- **A gutter** — the space between the two columns.

```
┌─────────────────────────────────────────────────────────────────┐
│  margin  │  column 1  │ gutter │  column 2  │  margin          │
│  left    │             │        │             │  right           │
│          │             │        │             │                  │
│  35mm    │  ~260px     │  20px  │  ~260px     │  30mm            │
│          │             │        │             │                  │
├──────────┼─────────────┼────────┼─────────────┼──────────────────┤
│          │  H1: spans full width                    │            │
│          │  H2: spans full width                    │            │
│          ├─────────────┤        ├─────────────┤                  │
│          │  H3+ prose  │        │  H3+ prose  │                  │
│          │  lists      │        │  lists      │                  │
│          │  tables     │        │  tables     │                  │
│          │  callouts   │        │  callouts   │                  │
│          ├─────────────┴────────┴─────────────┤                  │
│          │  wide code block (spans both cols)  │                  │
│          ├─────────────┤        ├─────────────┤                  │
│          │  narrow code│        │  more prose │                  │
│          │  fits 1 col │        │             │                  │
└──────────┴─────────────┴────────┴─────────────┴──────────────────┘
```

### Grid rules

The system enforces these rules:

1. **H1 and H2 always span both columns.** They are section-level markers that establish context for everything below them. A reader scanning the page should see the section title at full width before diving into columns.

2. **H3 and below sit within a single column.** Subsection headings, prose paragraphs, lists, tables, and callouts render at column width (~260px). This creates the dense, newspaper-like layout that Swiss typography is known for.

3. **Code blocks are width-adaptive.** Each code block is measured against the column width. If its longest line fits within the column, it renders at column width. If it overflows, it automatically spans both columns (full-width).

4. **The gutter is sacred.** No content enters the gutter. It is the breathing space between columns. Its width is a design token derived from the baseline grid.

5. **The baseline grid rules vertical rhythm.** Every text line, every spacing gap, every padding value is a multiple of the baseline unit (6px). This creates consistent vertical alignment across both columns — a reader scanning horizontally sees text lines at the same height in both columns.

---

## The Semantic Design System

### What "semantic" means here

"Semantic" means that layout decisions are expressed in terms of **what** something is and **why** it's spaced that way, not in terms of raw pixel values. Consider the difference:

**Non-semantic (current):**
```tsx
<div style={{ marginTop: 20, marginBottom: 8 }}>
```

**Semantic (new):**
```tsx
<div style={{ marginTop: 'var(--space-h2-before)', marginBottom: 'var(--space-h2-after)' }}>
```

The semantic version tells you *why* the spacing exists (it's the H2 spacing contract). The non-semantic version tells you *how much* space there is but not *why*. When you change `--space-h2-before`, every H2 in the entire system updates. When you change `20`, you must find every `20` and decide if it's an H2 margin or something else.

### Token hierarchy

The design tokens are organized in three layers:

```
Layer 1: Primitives (derived from the baseline grid)
  --baseline: 6px
  --gutter: calc(var(--baseline) * 3.33)   → 20px
  --page-width: 794px
  --page-height: 1123px
  --margin-top: 94px
  --margin-bottom: 76px
  --margin-left: 132px
  --margin-right: 113px

Layer 2: Layout tokens (derived from primitives)
  --content-width: calc(var(--page-width) - var(--margin-left) - var(--margin-right))
  --column-width: calc((var(--content-width) - var(--gutter)) / 2)
  --column-left-start: 0
  --column-right-start: calc(var(--column-width) + var(--gutter))

Layer 3: Semantic spacing (derived from primitives)
  --space-h1-after: calc(var(--baseline) * 6)    → 36px
  --space-h2-before: calc(var(--baseline) * 3.3) → 20px
  --space-h2-after: calc(var(--baseline) * 1.3)  → 8px
  --space-h3-before: calc(var(--baseline) * 4)   → 24px
  --space-h3-after: calc(var(--baseline) * 2)    → 12px
  --space-paragraph-after: calc(var(--baseline) * 2) → 12px
  --space-code-padding-y: calc(var(--baseline) * 2) → 12px
  --space-code-padding-x: calc(var(--baseline) * 3) → 18px
  --space-callout-padding: calc(var(--baseline) * 2) → 12px
  --space-table-cell-padding: calc(var(--baseline) * 1.3) → 8px
```

### Why CSS custom properties instead of JS constants

The current system uses TypeScript constants (`HEADING_CONFIGS`, `BLOCK_PADDING`, etc.) and inline styles. This works but has three problems:

1. **No theming without code changes.** To adjust the spacing system, you must edit TypeScript files and rebuild.
2. **No media query adaptation.** CSS custom properties can be overridden in `@media` queries. TypeScript constants cannot.
3. **No DevTools inspection.** CSS custom properties appear in the browser's DevTools and can be tweaked live. Inline styles computed from JS constants are opaque.

The new system defines all tokens as CSS custom properties on `:root` (or `.page`). React components reference these variables. The TypeScript token constants become a fallback / initial value generator.

```css
:root {
  --baseline: 6px;
  --gutter: 20px;
  --font-body: 'Newsreader', Georgia, serif;
  --font-heading: 'Inter', 'Helvetica Neue', sans-serif;
  --font-code: 'JetBrains Mono', Menlo, monospace;
  /* ... all tokens ... */
}
```

```tsx
// Component references the token
<h2 style={{
  fontFamily: 'var(--font-heading)',
  fontSize: 'var(--size-h2)',
  marginTop: 'var(--space-h2-before)',
  marginBottom: 'var(--space-h2-after)',
}}>
```

---

## Architecture Changes

### What changes from Phase 1

The Phase 1 system has four layers: input, measurement, pagination, and components. The two-column grid affects three of these layers:

```
Layer             Phase 1                      Phase 2 (this ticket)
────────────────  ───────────────────────────  ───────────────────────────────
Input             unchanged                    unchanged
Measurement       single-width measurement     two-width measurement:
                  for page-width blocks         column-width AND page-width
Pagination        single-column page flow       two-column grid flow
                                               with column balancing
Components        single-column flow layout     grid-aware components:
                  (all blocks full-width)       full-width or column-width
                                               based on block type + content
Theme             JS constants + inline styles  CSS custom properties
                                               + semantic tokens + grid CSS
```

### New files

```
pretext-print-layout/src/
├── theme/
│   ├── tokens.css          ← NEW: all CSS custom properties
│   ├── grid.css            ← NEW: grid layout classes and regions
│   ├── fonts.css           (existing, unchanged)
│   ├── print.css           (updated for grid)
│   └── tokens.ts           (updated: generates CSS vars from baselines)
├── measurement/
│   ├── measure-code.ts     (updated: two-width measurement)
│   └── measure.ts          (updated: grid-aware dispatch)
├── pagination/
│   ├── paginate.ts         (updated: two-column flow)
│   └── grid-layout.ts      ← NEW: column assignment + balancing
└── components/
    ├── Page.tsx             (updated: grid container)
    ├── Document.tsx         (updated: grid-aware measurement pipeline)
    ├── GridRegion.tsx       ← NEW: semantic grid region wrapper
    ├── Heading.tsx          (updated: grid placement by level)
    ├── CodeBlock.tsx        (updated: adaptive width, smaller font)
    ├── ProseBlock.tsx       (updated: column-width)
    ├── TableBlock.tsx       (updated: column-width or full-width)
    └── ... (other components updated similarly)
```

### Data flow with grid

```
Markdown string
    │
    ▼
┌──────────────┐
│  Input Layer  │  Parse → Content blocks (unchanged)
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│  Grid-Aware Measure   │  For each block, measure at TWO widths:
│                       │    columnWidth (~260px) and fullWidth (~540px)
│                       │  Store both measurements per block.
│                       │  Code blocks: compare longest line to columnWidth
│                       │    → decide gridSpan: 'column' | 'full'
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│  Two-Column Paginator │  Flow blocks into a two-column grid:
│                       │    H1, H2 → full-width row
│                       │    column blocks → fill left column, then right
│                       │    wide code → full-width row
│                       │  Balance column heights at page boundaries.
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│  Grid-Aware Render    │  Each block knows its grid placement:
│                       │    gridColumn: 'full' | 'left' | 'right'
│                       │  Render inside CSS Grid with named regions.
└──────────────────────┘
```

---

## Grid-Aware Measurement

### Measuring at two widths

Every block is now measured at two widths: the single-column width and the full-page content width. This tells the paginator and renderer how much space the block needs in each context.

```typescript
// src/measurement/grid-layout.ts

export interface GridMeasurement {
  blockId: string;

  /** Height when rendered at column width */
  columnHeightPx: number;
  columnLineCount: number;

  /** Height when rendered at full page width */
  fullWidthHeightPx: number;
  fullWidthLineCount: number;

  /** Natural (unwrapped) width — widest single line */
  naturalWidthPx: number;

  /** Grid placement decision */
  gridSpan: GridSpan;
}

export type GridSpan =
  | { type: 'full' }           // H1, H2, wide code — always spans both columns
  | { type: 'column' }         // H3+, prose, list, table, callout, narrow code
  | { type: 'adaptive' };      // code blocks — decide based on naturalWidthPx

export interface GridLayoutConfig {
  columnWidthPx: number;
  fullWidthPx: number;
  gutterPx: number;
}
```

### The measurement pipeline

```typescript
// src/measurement/measure.ts (updated)

function measureBlockGrid(
  block: ContentBlock,
  config: GridLayoutConfig,
): GridMeasurement {
  // Step 1: Determine grid span type based on block type
  const spanType = getGridSpanType(block);

  // Step 2: Measure at column width
  const columnMeasure = measureBlock(block, config.columnWidthPx);

  // Step 3: Measure at full width
  const fullMeasure = measureBlock(block, config.fullWidthPx);

  // Step 4: Compute natural width (for code blocks)
  const naturalWidth = computeNaturalWidth(block);

  // Step 5: Decide grid span for adaptive blocks
  let gridSpan: GridSpan;
  switch (spanType) {
    case 'full':
      gridSpan = { type: 'full' };
      break;
    case 'column':
      gridSpan = { type: 'column' };
      break;
    case 'adaptive':
      // Code block: if longest line exceeds column width, span full
      const effectiveWidth = naturalWidth + CODE_PADDING.left + CODE_PADDING.right;
      gridSpan = effectiveWidth > config.columnWidthPx
        ? { type: 'full' }
        : { type: 'column' };
      break;
  }

  return {
    blockId: block.id,
    columnHeightPx: columnMeasure.heightPx,
    columnLineCount: columnMeasure.lineCount,
    fullWidthHeightPx: fullMeasure.heightPx,
    fullWidthLineCount: fullMeasure.lineCount,
    naturalWidthPx: naturalWidth,
    gridSpan,
  };
}

function getGridSpanType(block: ContentBlock): 'full' | 'column' | 'adaptive' {
  switch (block.type) {
    case 'heading':
      // H1 and H2 span full width; H3+ sit in columns
      return block.level <= 2 ? 'full' : 'column';
    case 'code':
      // Code blocks are adaptive — depends on content width
      return 'adaptive';
    case 'horizontal-rule':
    case 'page-break':
      return 'full';
    default:
      // Prose, list, table, callout, image → column
      return 'column';
  }
}

function computeNaturalWidth(block: ContentBlock): number {
  if (block.type === 'code') {
    // Measure the longest line in the code block
    const lines = block.text.split('\n');
    let maxWidth = 0;
    for (const line of lines) {
      const prepared = getOrCreatePrepared(line, FONTS.code.regular);
      const width = measureNaturalWidth(prepared as PreparedTextWithSegments);
      maxWidth = Math.max(maxWidth, width);
    }
    return maxWidth;
  }
  return 0; // Not relevant for non-code blocks
}
```

### Smaller code font for columns

Code blocks at column width need a smaller font to maintain readability. The design tokens define two code font sizes:

```css
:root {
  --size-code-full: 9px;     /* code in full-width context */
  --size-code-column: 8px;   /* code in column context */
}
```

When a code block spans full width (because its lines don't fit in a column), it uses `--size-code-full`. When it fits in a column, it uses `--size-code-column`. The Pretext measurement uses the corresponding font string for each measurement context.

---

## Two-Column Pagination

### The column-flow problem

Single-column pagination is simple: stack blocks vertically until the page is full, then start a new page. Two-column pagination is harder because content must flow into two parallel columns, and the columns should be roughly balanced in height.

The key question: **How do we assign blocks to columns?** There are several strategies:

**Strategy 1: Left-first fill.** Fill the left column until it's full, then fill the right column. Simple but produces unbalanced columns — the left column might be 90% full while the right is 40% full.

**Strategy 2: Alternating.** Alternate blocks between left and right columns. Produces balanced columns but breaks the reading order — the reader must jump between columns to follow the narrative.

**Strategy 3: Section-based.** Assign all content under an H2 to a column pair. Within the pair, fill left column first, then right. If the section overflows both columns, continue on the next page. This is the correct strategy for narrative documents.

**Strategy 4: Greedy balance.** Process blocks in reading order. Maintain two column cursors (leftHeight, rightHeight). For each column block, assign it to the shorter column. For full-width blocks, emit a full-width row. This produces balanced columns while preserving reading order.

**Chosen strategy: Greedy balance.** It preserves reading order (critical for narrative reports), produces balanced columns, and handles full-width interludes (H2, wide code) naturally.

### Pagination algorithm

```typescript
// src/pagination/grid-paginate.ts

interface GridPage {
  pageNumber: number;
  rows: GridRow[];
  leftColumnHeightPx: number;
  rightColumnHeightPx: number;
}

type GridRow =
  | { type: 'full-width'; block: ContentBlock; heightPx: number }
  | { type: 'two-column'; left: GridCell | null; right: GridCell | null }
  | { type: 'single-column'; column: 'left' | 'right'; cell: GridCell };

interface GridCell {
  block: ContentBlock;
  heightPx: number;
}

function gridPaginate(
  blocks: ContentBlock[],
  gridMeasurements: Map<string, GridMeasurement>,
  config: GridLayoutConfig & { pageHeightPx: number },
): GridPage[] {
  const pages: GridPage[] = [];
  let currentPage = createGridPage(1);
  let leftCursor = 0;   // height used in left column
  let rightCursor = 0;  // height used in right column

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const gm = gridMeasurements.get(block.id)!;

    // ── Explicit page break ──
    if (block.type === 'page-break') {
      pages.push(currentPage);
      currentPage = createGridPage(pages.length + 1);
      leftCursor = 0;
      rightCursor = 0;
      continue;
    }

    // ── Full-width block (H1, H2, wide code, horizontal rule) ──
    if (gm.gridSpan.type === 'full') {
      const height = gm.fullWidthHeightPx;

      // If it doesn't fit, new page
      const maxCursor = Math.max(leftCursor, rightCursor);
      if (maxCursor + height > config.pageHeightPx) {
        pages.push(currentPage);
        currentPage = createGridPage(pages.length + 1);
        leftCursor = 0;
        rightCursor = 0;
      }

      currentPage.rows.push({
        type: 'full-width',
        block,
        heightPx: height,
      });
      // Full-width block resets both column cursors to the same baseline
      leftCursor = Math.max(leftCursor, rightCursor) + height;
      rightCursor = leftCursor;
      continue;
    }

    // ── Column block (H3+, prose, list, table, callout, narrow code) ──
    const height = gm.columnHeightPx;

    // Greedy balance: assign to shorter column
    const targetColumn: 'left' | 'right' =
      leftCursor <= rightCursor ? 'left' : 'right';

    const targetCursor = targetColumn === 'left' ? leftCursor : rightCursor;

    // If it doesn't fit in the shorter column, try the other
    if (targetCursor + height > config.pageHeightPx) {
      const otherCursor = targetColumn === 'left' ? rightCursor : leftCursor;
      if (otherCursor + height <= config.pageHeightPx) {
        // Put it in the other column
        const otherColumn = targetColumn === 'left' ? 'right' : 'left';
        currentPage.rows.push({
          type: 'single-column',
          column: otherColumn,
          cell: { block, heightPx: height },
        });
        if (otherColumn === 'left') leftCursor += height;
        else rightCursor += height;
        continue;
      }

      // Neither column has room — new page
      pages.push(currentPage);
      currentPage = createGridPage(pages.length + 1);
      leftCursor = 0;
      rightCursor = 0;
    }

    // Place in target column
    currentPage.rows.push({
      type: 'single-column',
      column: targetColumn,
      cell: { block, heightPx: height },
    });
    if (targetColumn === 'left') leftCursor += height;
    else rightCursor += height;
  }

  if (currentPage.rows.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}
```

### Orphan prevention for headings

H3 headings within columns need orphan prevention: an H3 should not appear at the bottom of a column without at least its first paragraph. The algorithm checks:

```typescript
// Before placing an H3, look ahead at the next block
if (block.type === 'heading' && block.level >= 3) {
  const nextBlock = blocks[i + 1];
  if (nextBlock) {
    const nextGm = gridMeasurements.get(nextBlock.id);
    const combinedHeight = gm.columnHeightPx + (nextGm?.columnHeightPx ?? 0);

    if (targetCursor + combinedHeight > config.pageHeightPx) {
      // Move to next page (or other column) instead of orphaning
    }
  }
}
```

---

## CSS Grid Implementation

### The grid CSS

The CSS Grid is defined with named areas that components reference:

```css
/* src/theme/grid.css */

.page-content {
  display: grid;
  grid-template-columns:
    var(--column-width)
    var(--gutter)
    var(--column-width);
  grid-template-rows: auto;
  grid-template-areas:
    "full   full   full"
    "left   gutter right";
  row-gap: 0;
  column-gap: 0;
}

/* Full-width block: spans all 3 columns (left col + gutter + right col) */
.grid-full {
  grid-column: 1 / -1;     /* spans all columns */
  grid-area: full;
}

/* Left column content */
.grid-left {
  grid-column: 1;
}

/* Right column content */
.grid-right {
  grid-column: 3;
}

/* Gutter — empty space, no content */
.grid-gutter {
  grid-column: 2;
}
```

### Semantic grid region wrapper

A React component that wraps a block and assigns the correct grid class based on the block's grid placement:

```tsx
// src/components/GridRegion.tsx

import React from 'react';

export type GridPlacement = 'full' | 'left' | 'right';

interface GridRegionProps {
  placement: GridPlacement;
  children: React.ReactNode;
}

export function GridRegion({ placement, children }: GridRegionProps) {
  const className = placement === 'full'
    ? 'grid-full'
    : placement === 'left'
    ? 'grid-left'
    : 'grid-right';

  return <div className={className}>{children}</div>;
}
```

### Page component with grid

```tsx
// src/components/Page.tsx (updated)

export function GridPage({ page }: { page: GridPage }) {
  return (
    <div className="page" style={{
      width: 'var(--page-width)',
      minHeight: 'var(--page-height)',
      /* ... other page styles ... */
    }}>
      <div className="page-content">
        {page.rows.map((row, idx) => (
          <GridRowRenderer key={idx} row={row} />
        ))}
      </div>
      <div className="page-number">{page.pageNumber}</div>
    </div>
  );
}

function GridRowRenderer({ row }: { row: GridRow }) {
  switch (row.type) {
    case 'full-width':
      return (
        <GridRegion placement="full">
          <BlockRenderer block={row.block} />
        </GridRegion>
      );
    case 'single-column':
      return (
        <GridRegion placement={row.column}>
          <BlockRenderer block={row.cell.block} />
        </GridRegion>
      );
    case 'two-column':
      return (
        <>
          <GridRegion placement="left">
            {row.left && <BlockRenderer block={row.left.block} />}
          </GridRegion>
          <GridRegion placement="right">
            {row.right && <BlockRenderer block={row.right.block} />}
          </GridRegion>
        </>
      );
  }
}
```

---

## CSS Custom Properties (Full Token Sheet)

```css
/* src/theme/tokens.css */

:root {
  /* ── Primitives ─────────────────────────────────────── */
  --baseline: 6px;
  --page-width: 794px;        /* A4 at 96dpi minus nothing — the physical page */
  --page-height: 1123px;
  --margin-top: 94px;         /* 25mm */
  --margin-bottom: 76px;      /* 20mm */
  --margin-left: 132px;       /* 35mm */
  --margin-right: 113px;      /* 30mm */

  /* ── Layout ─────────────────────────────────────────── */
  --content-width: calc(var(--page-width) - var(--margin-left) - var(--margin-right));
  --gutter: calc(var(--baseline) * 3.33);  /* 20px */
  --column-width: calc((var(--content-width) - var(--gutter)) / 2);  /* ~260px */

  /* ── Colors ─────────────────────────────────────────── */
  --color-text: #1a1a1a;
  --color-text-light: #555555;
  --color-text-muted: #999999;
  --color-border: #333333;
  --color-border-light: #e0e0e0;
  --color-background: #ffffff;
  --color-code-bg: #f5f5f5;
  --color-inline-code-bg: #f0f0f0;
  --color-inline-code-text: #333333;
  --color-callout-summary: #059669;
  --color-callout-summary-bg: #f4faf7;
  --color-callout-note: #2563eb;
  --color-callout-note-bg: #f7f9ff;
  --color-callout-warning: #dc2626;
  --color-callout-warning-bg: #fef7f7;
  --color-callout-default-bg: #f9f9f9;

  /* ── Fonts ──────────────────────────────────────────── */
  --font-body: 'Newsreader', Georgia, serif;
  --font-heading: 'Inter', 'Helvetica Neue', sans-serif;
  --font-code: 'JetBrains Mono', Menlo, monospace;

  /* ── Type sizes ─────────────────────────────────────── */
  --size-h1: 28px;
  --size-h2: 22px;
  --size-h3: 17px;
  --size-h4: 14px;
  --size-body: 10.5px;
  --size-code-full: 9px;
  --size-code-column: 8px;
  --size-table: 9.5px;
  --size-caption: 8px;
  --size-inline-code: 9.5px;

  /* ── Line heights ───────────────────────────────────── */
  --leading-h1: 36px;
  --leading-h2: 28px;
  --leading-h3: 24px;
  --leading-h4: 20px;
  --leading-body: 16px;
  --leading-code: 14px;
  --leading-table: 15px;

  /* ── Semantic spacing (all multiples of baseline) ───── */
  --space-h1-after: calc(var(--baseline) * 6);       /* 36px */
  --space-h2-before: calc(var(--baseline) * 3.33);   /* 20px */
  --space-h2-after: calc(var(--baseline) * 1.33);    /* 8px */
  --space-h3-before: calc(var(--baseline) * 4);      /* 24px */
  --space-h3-after: calc(var(--baseline) * 2);       /* 12px */
  --space-h4-before: calc(var(--baseline) * 3);      /* 18px */
  --space-h4-after: calc(var(--baseline) * 1.33);    /* 8px */
  --space-paragraph-after: calc(var(--baseline) * 2); /* 12px */
  --space-code-padding-y: calc(var(--baseline) * 2); /* 12px */
  --space-code-padding-x: calc(var(--baseline) * 3); /* 18px */
  --space-callout-padding: calc(var(--baseline) * 2);/* 12px */
  --space-callout-margin: calc(var(--baseline) * 2); /* 12px */
  --space-table-cell-pad: calc(var(--baseline) * 1.33); /* 8px */
  --space-table-header-pad: calc(var(--baseline) * 1.67); /* 10px */
  --space-list-item-gap: calc(var(--baseline) * 0.67); /* 4px */
}
```

---

## Component Updates

### Heading: grid-aware placement

Headings are the simplest case because their grid placement depends only on their level:

```tsx
// src/components/Heading.tsx (updated)

export function Heading({ block }: HeadingProps) {
  const isFullWidth = block.level <= 2;  // H1, H2 span both columns
  const levelKey = `h${block.level}` as const;

  return React.createElement(`h${block.level}`, {
    className: isFullWidth ? 'grid-full' : undefined,
    style: {
      fontFamily: 'var(--font-heading)',
      fontSize: `var(--size-${levelKey})`,
      fontWeight: block.level <= 2 ? 700 : block.level === 3 ? 600 : 500,
      lineHeight: `var(--leading-${levelKey})`,
      letterSpacing: block.level === 1 ? '-0.02em' : block.level === 2 ? '-0.01em' : '0em',
      marginTop: `var(--space-${levelKey}-before)`,
      marginBottom: `var(--space-${levelKey}-after)`,
      color: 'var(--color-text)',
      // Column-width headings restrict their text width
      maxWidth: isFullWidth ? 'none' : 'var(--column-width)',
    },
    children: block.text,
  });
}
```

### CodeBlock: adaptive width with smaller column font

The code block is the most interesting case. It measures its natural width and decides whether to span full or sit in a column. When in a column, it uses a smaller font:

```tsx
// src/components/CodeBlock.tsx (updated)

interface CodeBlockProps {
  block: CodeBlockType;
  /** Decided by the grid measurement — 'full' or 'column' */
  gridSpan: 'full' | 'column';
}

export function CodeBlockComponent({ block, gridSpan }: CodeBlockProps) {
  const lines = block.text.split('\n');
  const isInColumn = gridSpan === 'column';

  return (
    <div
      className={isInColumn ? undefined : 'grid-full'}
      style={{
        fontFamily: 'var(--font-code)',
        fontSize: isInColumn ? 'var(--size-code-column)' : 'var(--size-code-full)',
        lineHeight: 'var(--leading-code)',
        backgroundColor: 'var(--color-code-bg)',
        borderLeft: `2px solid var(--color-border)`,
        padding: 'var(--space-code-padding-y) var(--space-code-padding-x)',
        marginBottom: 'var(--space-paragraph-after)',
        overflow: 'hidden',
        // Column code blocks have slightly less padding
        paddingLeft: isInColumn ? '12px' : 'var(--space-code-padding-x)',
        paddingRight: isInColumn ? '12px' : 'var(--space-code-padding-x)',
      }}
    >
      {/* Language label */}
      {block.language && block.language !== 'text' && (
        <div style={{
          fontFamily: 'var(--font-heading)',
          fontSize: '7px',
          color: 'var(--color-text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginBottom: '8px',
          opacity: 0.6,
        }}>
          {formatLanguageName(block.language)}
        </div>
      )}
      {/* Lines with dimmed line numbers */}
      {lines.map((line, idx) => (
        <div key={idx} style={{ display: 'flex' }}>
          <span style={{
            width: '24px',
            textAlign: 'right',
            paddingRight: '8px',
            color: 'var(--color-text-muted)',
            userSelect: 'none',
            flexShrink: 0,
            opacity: 0.4,
            fontSize: isInColumn ? '7px' : '8px',
          }}>
            {idx + 1}
          </span>
          <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {line || '\u00A0'}
          </span>
        </div>
      ))}
    </div>
  );
}
```

### ProseBlock, ListBlock, TableBlock, CalloutBlock

These blocks always render at column width. They receive no `gridSpan` prop — their parent `GridRegion` handles the column placement:

```tsx
// All column blocks follow this pattern:
// 1. No grid-full class → they naturally take column width
// 2. All spacing references CSS custom properties
// 3. maxWidth is set to var(--column-width) for safety

export function ProseBlockComponent({ block }: ProseBlockProps) {
  return (
    <div style={{
      fontFamily: 'var(--font-body)',
      fontSize: 'var(--size-body)',
      lineHeight: 'var(--leading-body)',
      color: 'var(--color-text)',
      marginBottom: 'var(--space-paragraph-after)',
      hyphens: 'auto',
      maxWidth: 'var(--column-width)',
    }}>
      <InlineContentRenderer content={block.inlineContent} />
    </div>
  );
}
```

### Document component: the full pipeline

```tsx
// src/components/Document.tsx (updated)

export function Document({ markdown }: DocumentProps) {
  const { pages } = useMemo(() => {
    // Step 1: Parse
    const mdast = parseMarkdown(markdown);
    const blocks = mdastToBlocks(mdast);

    // Step 2: Grid-aware measurement
    const config = getGridLayoutConfig();
    const gridMeasurements = new Map<string, GridMeasurement>();
    for (const block of blocks) {
      gridMeasurements.set(block.id, measureBlockGrid(block, config));
    }

    // Step 3: Two-column pagination
    const result = gridPaginate(blocks, gridMeasurements, {
      ...config,
      pageHeightPx: PAGE_PX.contentHeight,
    });

    return { pages: result };
  }, [markdown]);

  return (
    <div className="document">
      {pages.map((page) => (
        <GridPage key={page.pageNumber} page={page} />
      ))}
    </div>
  );
}

function getGridLayoutConfig(): GridLayoutConfig {
  const style = getComputedStyle(document.documentElement);
  const columnWidth = parseInt(style.getPropertyValue('--column-width'));
  const fullWidth = parseInt(style.getPropertyValue('--content-width'));
  const gutter = parseInt(style.getPropertyValue('--gutter'));
  return { columnWidthPx: columnWidth, fullWidthPx: fullWidth, gutterPx: gutter };
}
```

---

## Phased Implementation Plan

### Phase 1: CSS custom properties and grid CSS (Day 1)

**Goal:** Replace JS constants with CSS custom properties and add the grid CSS.

**Steps:**
1. Create `src/theme/tokens.css` with all custom properties
2. Create `src/theme/grid.css` with grid layout classes
3. Update `src/main.tsx` to import `tokens.css`
4. Update each component to reference `var(--*)` instead of JS constants
5. Verify visual output matches Phase 1 single-column layout (no regressions)

**Validation:** All 22 existing tests pass. Visual comparison with current rendering.

### Phase 2: Grid-aware measurement (Day 2)

**Goal:** Measure every block at both column and full width. Store `GridMeasurement` alongside `BlockMeasurement`.

**Steps:**
1. Create `src/measurement/grid-layout.ts` with `GridMeasurement` types
2. Create `src/measurement/measure-grid.ts` with `measureBlockGrid()`
3. Update `src/measurement/measure-code.ts` to measure natural width for adaptive decision
4. Add `FONTS.code.column` font string (8px instead of 9px)
5. Write tests for grid measurement: verify H1/H2 are full-width, H3+ are column, code is adaptive

### Phase 3: Two-column pagination (Day 3–4)

**Goal:** Implement `gridPaginate()` with greedy balance and orphan prevention.

**Steps:**
1. Create `src/pagination/grid-paginate.ts` with the algorithm above
2. Implement greedy balance column assignment
3. Implement orphan prevention for H3+ headings
4. Handle page breaks and full-width interludes
5. Write tests: verify column balance, full-width rows, orphan prevention

### Phase 4: Grid-aware rendering (Day 5)

**Goal:** Render paginated grid output using CSS Grid.

**Steps:**
1. Create `src/components/GridRegion.tsx`
2. Update `src/components/Page.tsx` to use CSS Grid with `grid-template-columns`
3. Update `src/components/Document.tsx` to use grid measurement and pagination
4. Update `BlockRenderer` to pass `gridSpan` to `CodeBlock`
5. Update `Heading.tsx` for H1/H2 full-width and H3+ column-width
6. Test with the full Book OCR report

### Phase 5: Polish and print (Day 6)

**Goal:** Tune spacing, fix print CSS for grid, verify PDF output.

**Steps:**
1. Update `print.css` for grid layout
2. Tune column balance thresholds
3. Test print output
4. Visual review with section screenshots

---

## Risks and Open Questions

| Risk | Impact | Mitigation |
|------|--------|------------|
| **CSS Grid + print compatibility.** Not all browsers render CSS Grid identically in `@media print`. | Medium | Test print output in Chrome specifically. Fall back to flexbox if needed. |
| **Column balance quality.** Greedy balance may produce visually unbalanced columns when blocks vary widely in height. | Low — acceptable for MVP | Future: implement a best-fit bin-packing algorithm for better balance. |
| **Code block width decision accuracy.** Pretext measurement at 8px may not perfectly match CSS rendering at 8px. | Medium — code blocks may promote to full-width unnecessarily. | Add a 10% tolerance when comparing natural width to column width. |
| **Reading order confusion.** Two-column layout changes the reading pattern from top-to-bottom to top-to-bottom-then-across. | Low — standard for print. | Ensure columns are visually distinct (gutter) and left/right reading order is clear. |

**Open questions:**
1. Should tables always be column-width, or should wide tables (many columns) also promote to full-width?
2. Should the system support a single-column fallback for sections that don't work well in two columns?
3. How should images and diagrams (future) interact with the column grid?

---

## File Reference

### Existing files that change

| File | Change |
|------|--------|
| `pretext-print-layout/src/theme/tokens.ts` | Generate CSS vars instead of (or in addition to) JS constants |
| `pretext-print-layout/src/theme/print.css` | Add grid print styles |
| `pretext-print-layout/src/measurement/measure-code.ts` | Add natural width measurement, two-size font support |
| `pretext-print-layout/src/measurement/measure.ts` | Add `measureBlockGrid()` dispatch |
| `pretext-print-layout/src/measurement/fonts.ts` | Add `code.column` font string at 8px |
| `pretext-print-layout/src/pagination/paginate.ts` | Keep as single-column fallback; new grid-paginate is separate |
| `pretext-print-layout/src/components/Document.tsx` | Use grid measurement + grid pagination pipeline |
| `pretext-print-layout/src/components/Page.tsx` | CSS Grid container, grid row rendering |
| `pretext-print-layout/src/components/Heading.tsx` | Grid-aware placement by level |
| `pretext-print-layout/src/components/CodeBlock.tsx` | Adaptive width prop, smaller column font |
| `pretext-print-layout/src/components/BlockRenderer.tsx` | Pass gridSpan context to blocks |
| `pretext-print-layout/src/components/ProseBlock.tsx` | CSS var references, column-width max |
| `pretext-print-layout/src/components/TableBlock.tsx` | CSS var references, column-width |
| `pretext-print-layout/src/components/CalloutBlock.tsx` | CSS var references, column-width |
| `pretext-print-layout/src/components/ListBlock.tsx` | CSS var references, column-width |
| `pretext-print-layout/src/main.tsx` | Import tokens.css and grid.css |

### New files

| File | Purpose |
|------|---------|
| `src/theme/tokens.css` | All CSS custom properties |
| `src/theme/grid.css` | CSS Grid layout classes |
| `src/measurement/grid-layout.ts` | GridMeasurement types, GridLayoutConfig |
| `src/measurement/measure-grid.ts` | `measureBlockGrid()` function |
| `src/pagination/grid-paginate.ts` | Two-column pagination algorithm |
| `src/components/GridRegion.tsx` | Semantic grid region wrapper |

### Parent ticket files (reference, not changed)

| File | Relevance |
|------|-----------|
| `pretext-print-layout/src/input/content-model.ts` | Content types — unchanged |
| `pretext-print-layout/src/input/parse-markdown.ts` | Parser — unchanged |
| `pretext-print-layout/src/input/mdast-to-blocks.ts` | Converter — unchanged |
| `pretext-print-layout/src/measurement/cache.ts` | Pretext handle cache — unchanged |
| `ttmp/.../PRETEXT-PRINT-LAYOUT-001/.../sources/` | Pretext API documentation |

