---
title: "Source: 05-pretext-deepwiki-overview.md"
doc_type: reference
status: active
intent: long-term
topics:
  - pretext
ticket: PRETEXT-PRINT-LAYOUT-001
---

## Overview

Relevant source files
- [AGENTS.md](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1)
- [CHANGELOG.md](https://github.com/chenglou/pretext/blob/796b4691/CHANGELOG.md?plain=1)
- [CLAUDE.md](https://github.com/chenglou/pretext/blob/796b4691/CLAUDE.md?plain=1)
- [README.md](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1)
- [package.json](https://github.com/chenglou/pretext/blob/796b4691/package.json)

This document introduces pretext, a high-performance text measurement library for the browser. It covers the problem domain, the two-phase solution architecture, performance characteristics, accuracy validation, and internationalization support.

For detailed API documentation, see **API Reference**. For architecture deep-dives, see **Core Architecture**. For practical integration examples, see **Use Cases & Examples**.

---

## Purpose

Pretext predicts text block heights without triggering DOM layout reflow on the resize hot path. It achieves this by separating expensive text measurement (Phase 1: ) from fast layout computation (Phase 2: ), enabling sub-millisecond height prediction for responsive UIs.

**Sources:** [README.md1-5](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L1-L5) [package.json4](https://github.com/chenglou/pretext/blob/796b4691/package.json#L4-L4)

---

## The Problem: DOM Measurement Interleaving

When UI components independently measure text heights (e.g., a virtual scrolling list sizing 500 comments), each or call forces synchronous layout reflow. If components interleave DOM writes and reads without coordination, the browser re-computes layout for the entire document on every measurement. For 500 text blocks, this can cost **30ms+ per frame**.

**Diagram: DOM Measurement Interleaving Bottleneck**

This interleaving problem affects:

- **Virtual scrolling lists** that need row heights before mounting DOM nodes [README.md43](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L43-L43)
- **Masonry grids** and JS-driven flexbox-like implementations [README.md44](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L44-L44)
- **Preventing layout shift** when new text loads and scroll position needs re-anchoring [README.md46](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L46-L46)
- **Development-time verification** that labels don't overflow, without a browser [README.md45](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L45-L45)

**Sources:** [README.md5-8](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L5-L8) [README.md42-46](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L42-L46)

---

## The Solution: Two-Phase Measurement

Pretext inverts the measurement model by using canvas instead of DOM reads. Canvas calls bypass the layout engine entirely—they query the browser's font engine directly without triggering reflow [README.md5-6](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L5-L6)

### Phase 1:

Runs **once** when text first appears. It normalizes whitespace, segments the text using, applies glue rules, and measures segments via canvas [README.md31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L31-L31) It returns an opaque handle [README.md127](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L127-L127)

### Phase 2:

Runs **on every resize** or width change. It is the "cheap hot path" consisting of pure arithmetic over cached widths [README.md31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L31-L31) It avoids DOM reads, canvas calls, and string allocations [AGENTS.md57](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L57-L57)

**Diagram: Two-Phase Measurement Architecture**

**Sources:** [README.md25-31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L25-L31) [AGENTS.md49-58](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L49-L58)

---

## Performance Characteristics

Pretext achieves massive speedups by moving work out of the browser's reflow loop.

- **1500x speedup** is observed over traditional DOM interleaving in complex UI scenarios.
- **Sub-millisecond** execution for even with large batches of text, as it avoids DOM reads and canvas calls [AGENTS.md57](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L57-L57)

The cost is amortized—it runs once when text appears, then handles all subsequent resizes at pure arithmetic speed [README.md31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L31-L31)

**Sources:** [README.md31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L31-L31) [AGENTS.md57](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L57-L57)

---

## Accuracy Validation

Pretext is validated against browser DOM ground truth using extensive automated sweeps. It aims for high accuracy across different scripts and font configurations.

**Accuracy methodology:**

- **Browser Accuracy Sweeps:** Automated scripts compare library predictions against DOM ground truth in Chrome, Safari, and Firefox [package.json49-54](https://github.com/chenglou/pretext/blob/796b4691/package.json#L49-L54)
- **Probes:** Ad hoc measurement probes are used for word-sum accuracy validation [package.json75-76](https://github.com/chenglou/pretext/blob/796b4691/package.json#L75-L76)
- **Test Corpus:** Uses a shared corpus in for browser accuracy pages and benchmarks [AGENTS.md28](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L28-L28)
- **Regression Tracking:** Snapshots of accuracy rows are checked into the directory [AGENTS.md32](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L32-L32)

**Sources:** [package.json49-76](https://github.com/chenglou/pretext/blob/796b4691/package.json#L49-L76) [AGENTS.md28-36](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L28-L36)

---

## Internationalization Support

Pretext handles diverse scripts and complex text through browser-standard APIs and custom logic:

### Line Breaking & Segmentation

Uses for locale-aware segmentation [AGENTS.md50](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L50-L50) It distinguishes eight break kinds: normal text, collapsible spaces, preserved spaces, tabs, non-breaking glue (/), zero-width break opportunities, soft hyphens, and hard breaks [AGENTS.md56](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L56-L56)

### Bidirectional Text

Includes simplified bidi metadata helpers in for the rich path to handle mixed LTR/RTL text correctly [AGENTS.md26](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L26-L26)

### Script-Specific Handling

- **CJK:** Handles CJK grapheme splitting,, and kinsoku shori rules [CHANGELOG.md12](https://github.com/chenglou/pretext/blob/796b4691/CHANGELOG.md?plain=1#L12-L12) [CHANGELOG.md38](https://github.com/chenglou/pretext/blob/796b4691/CHANGELOG.md?plain=1#L38-L38)
- **Arabic:** Merges no-space punctuation clusters during to match browser behavior [AGENTS.md61](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L61-L61)
- **Emoji:** Implements an emoji width correction mechanism in [AGENTS.md24](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L24-L24)

**Sources:** [AGENTS.md50-65](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L50-L65) [CHANGELOG.md12-38](https://github.com/chenglou/pretext/blob/796b4691/CHANGELOG.md?plain=1#L12-L38)

---

## Code Architecture Map

**Diagram: Code Entity Mapping**

### Core Files

| File | Purpose | Key Exports |
| --- | --- | --- |
| [src/layout.ts](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts) | Core library entry point; keep fast and allocation-light [AGENTS.md22](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L22-L22) | ,, |
| [src/analysis.ts](https://github.com/chenglou/pretext/blob/796b4691/src/analysis.ts) | Normalization, segmentation, and glue rules [AGENTS.md23](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L23-L23) | analysis phase |
| [src/measurement.ts](https://github.com/chenglou/pretext/blob/796b4691/src/measurement.ts) | Canvas measurement runtime and metrics cache [AGENTS.md24](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L24-L24) | , emoji correction |
| [src/line-break.ts](https://github.com/chenglou/pretext/blob/796b4691/src/line-break.ts) | Internal line-walking core shared by rich layout APIs [AGENTS.md25](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L25-L25) | Line walking logic |
| [src/rich-inline.ts](https://github.com/chenglou/pretext/blob/796b4691/src/rich-inline.ts) | Helper for rich-text inline flow and chips [AGENTS.md27](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L27-L27) |  |

**Sources:** [AGENTS.md17-43](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L17-L43)

---

## Execution Flow

**Diagram: Two-Phase Execution Flow**

**Sources:** [README.md31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L31-L31) [AGENTS.md57-58](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L57-L58)

---

## Use Cases

Pretext enables high-performance web UIs that were previously difficult due to reflow costs:

### 1\. Height Prediction for Virtualization

Measure paragraph heights without touching the DOM [README.md22](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L22-L22) This allows proper virtualization/occlusion without guesstimates or expensive initial DOM mounting [README.md43](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L43-L43)

### 2\. Manual Line Layout

Use to get exact coordinates for rendering to Canvas, SVG, or WebGL [README.md58-60](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L58-L60)

### 3\. Multi-line "Shrink Wrap"

Use and to find the tightest container width that fits a multiline text block [README.md65-70](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L65-L70)

### 4\. Dynamic Obstacle Avoidance

Use as an iterator to flow text around floating images or obstacles by changing the for each individual line [README.md76-92](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L76-L92)

**Sources:** [README.md20-95](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L20-L95) [AGENTS.md40-43](https://github.com/chenglou/pretext/blob/796b4691/AGENTS.md?plain=1#L40-L43)