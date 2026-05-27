---
title: "Source: 04-api-reference-deepwiki.md"
doc_type: reference
status: active
intent: long-term
topics:
  - pretext
ticket: PRETEXT-PRINT-LAYOUT-001
---

## API Reference

Relevant source files
- [CHANGELOG.md](https://github.com/chenglou/pretext/blob/796b4691/CHANGELOG.md?plain=1)
- [CLAUDE.md](https://github.com/chenglou/pretext/blob/796b4691/CLAUDE.md?plain=1)
- [README.md](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1)
- [package.json](https://github.com/chenglou/pretext/blob/796b4691/package.json)
- [src/layout.ts](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts)

This page documents all public functions, types, and interfaces exported by the pretext library. It provides a comprehensive reference for the API surface area, function signatures, type definitions, and their relationships.

For detailed documentation of individual functions and their parameters, see:

- Phase 1 preparation functions: [prepare() and prepareWithSegments()](https://deepwiki.com/chenglou/pretext/5.1-prepare\(\)-and-preparewithsegments\(\))
- Phase 2 layout functions: [layout() and layoutWithLines()](https://deepwiki.com/chenglou/pretext/5.2-layout\(\)-and-layoutwithlines\(\))
- Cache and Locale management: [clearCache() and setLocale()](https://deepwiki.com/chenglou/pretext/5.3-clearcache\(\)-and-setlocale\(\))
- Type system details: [Type Definitions](https://deepwiki.com/chenglou/pretext/5.4-type-definitions)

For architectural context explaining why the API is structured this way, see [Core Architecture](https://deepwiki.com/chenglou/pretext/3-core-architecture).

---

## API Surface Overview

The library exports a focused set of functions and TypeScript types from [src/layout.ts](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts) The API is strictly organized around the two-phase measurement pattern: preparation (Phase 1) and layout (Phase 2).

**Diagram: Complete API Exports**

Sources: [src/layout.ts165-170](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L165-L170) [src/layout.ts521-525](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L521-L525) [src/layout.ts543-551](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L543-L551) [src/layout.ts608-620](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L608-L620) [src/layout.ts704-714](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L704-L714) [src/layout.ts742-745](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L742-L745) [README.md123-140](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L123-L140)

---

## Function Summary

| Function | Phase | Purpose | Performance | Required Input |
| --- | --- | --- | --- | --- |
|  | 1 | Measure and cache word widths (opaque handle) | ~17ms per 500 texts | text, font string |
|  | 1 | Like but exposes segment strings | ~17ms per 500 texts | text, font string |
|  | 2 | Compute block height via pure arithmetic | ~0.0002ms per text | PreparedText, maxWidth, lineHeight |
|  | 2 | Compute height + materialized line strings | ~0.15ms per 500 texts | PreparedTextWithSegments, maxWidth, lineHeight |
|  | 2 | Get line count and max width (shrinkwrap) | Very Fast | PreparedTextWithSegments, maxWidth |
|  | 2 | Route text one row at a time for dynamic widths | Hot Path | PreparedTextWithSegments, cursor, maxWidth |
|  | \- | Update and clear caches | Immediate | locale string |
|  | \- | Reset all internal measurement caches | Immediate | none |

Sources: [README.md31-33](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L31-L33) [README.md65-71](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L65-L71) [src/layout.ts12-14](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L12-L14) [src/layout.ts521-551](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L521-L551) [src/layout.ts608-620](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L608-L620) [src/layout.ts704-714](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L704-L714)

---

## Type System

**Diagram: Bridging Language Space to Code Entity Space**

Sources: [src/layout.ts104-145](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L104-L145)

### Core Type Definitions

**PreparedText** [src/layout.ts104-106](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L104-L106) An opaque handle representing analyzed and measured text. Use this for the fastest calls where line-by-line text access is not required.

**PreparedTextWithSegments** [src/layout.ts112-114](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L112-L114) A rich variant of the prepared handle that exposes the underlying array. Required for all line-materializing and rich geometry APIs.

**LayoutResult** [src/layout.ts121-124](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L121-L124)

**LayoutLine** [src/layout.ts131-136](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L131-L136)

**LineStats** [src/layout.ts126-129](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L126-L129)

Sources: [src/layout.ts104-145](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L104-L145)

---

## Usage Patterns

**Diagram: Typical Data Flow**

Sources: [src/layout.ts8-14](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L8-L14) [src/measurement.ts130-145](https://github.com/chenglou/pretext/blob/796b4691/src/measurement.ts#L130-L145) [README.md27-31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L27-L31)

### Basic Height Prediction

For use cases like virtual scrolling where you only need the block height.

### Dynamic Layout (Floating Obstacles)

For cases where width changes per line (e.g., flowing text around an image).

Sources: [README.md27-31](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L27-L31) [README.md78-92](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L78-L92)

---

## Function Call Requirements

### 1\. Font Descriptor

The parameter in must be a valid CSS font shorthand string (e.g., ). Pretext uses this string as a key for its internal measurement caches. Sources: [src/layout.ts9-11](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L9-L11) [README.md127](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L127-L127)

### 2\. Explicit lineHeight

Pretext does not read the DOM's property. You must provide the pixel value manually to or. Sources: [README.md128](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L128-L128) [src/layout.ts544-547](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L544-L547)

### 3\. Options (whiteSpace & wordBreak)

and accept an optional third argument to configure layout behavior:

- : (default) or (preserves spaces/tabs/breaks).
- : (default) or (prevents breaks between CJK/Hangul characters).
- : Numeric pixel value to match CSS. Sources: [src/layout.ts150-153](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L150-L153) [README.md33-40](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L33-L40) [README.md127](https://github.com/chenglou/pretext/blob/796b4691/README.md?plain=1#L127-L127)

---

## Cache Management

Pretext maintains a global to avoid redundant calls.

**Diagram: Cache Hierarchy**

Sources: [src/measurement.ts15-18](https://github.com/chenglou/pretext/blob/796b4691/src/measurement.ts#L15-L18) [src/layout.ts9-11](https://github.com/chenglou/pretext/blob/796b4691/src/layout.ts#L9-L11)

For details on managing memory or handling locale resets, see [clearCache() and setLocale()](https://deepwiki.com/chenglou/pretext/5.3-clearcache\(\)-and-setlocale\(\)).