---
title: "Source: 01-pretext-homepage.md"
doc_type: reference
status: active
intent: long-term
topics:
  - pretext
ticket: PRETEXT-PRINT-LAYOUT-001
---

Pure JS · Zero DOM reads · TypeScript-first

## Pretext

Text measurement that never touches the *DOM.*

Pretext measures and positions multiline text entirely through arithmetic — no `getBoundingClientRect`, no reflow, no thrashing. Fast on first call. Instant on every call after.

Editorial EngineDrag orbs · Click to pause · Zero DOM reads[▶](https://pretextjs.dev/pretext-breaker)

[

Pretext Breaker — Play the Game

A Breakout-style arcade game where every pixel is rendered with text. Smash word-bricks and watch text reflow in real time — powered by Pretext.js.

](https://pretextjs.dev/pretext-breaker)

14k+

GitHub stars for Pretext

0

DOM reads in Pretext layout()

~2ms

Pretext lays out 1,000 blocks

12+

Writing systems Pretext supports

## Why Pretext.js exists: every DOM measurement is a performance trap.

Every time your JavaScript calls **getBoundingClientRect()**, **offsetHeight**, or **scrollHeight** on a DOM node, the browser must pause script execution, flush any pending style changes, and perform a full rendering pass — just to answer your question about a box's size.

This is called **forced synchronous reflow**, and it is one of the most expensive operations a browser can perform. In a tight loop — say, measuring a thousand items in a virtual scrolling list — it causes thrashing: the browser alternates between rendering and JavaScript execution hundreds of times per frame, grinding even modern hardware to a halt.

The cruel irony is that most of the time, you only need a number: how many pixels tall will this text be, given this container width? There is no reason that question should require touching the DOM at all. Pretext exists to prove exactly that.

```
// Forces browser layout on every iteration
const heights = items.map((item) => {
  const el = createElement(item.text);
  document.body.appendChild(el);

  // ← forces layout reflow here
  const h = el.getBoundingClientRect().height;
  reflow!

  document.body.removeChild(el);
  return h;
});

// 1000 items = 1000 reflows = ~94ms ≈ 6 dropped frames
```

// how pretext works

## How Pretext.js works: measure once, lay out forever.

Drag the divider to compare the traditional DOM approach with Pretext. One triggers reflow on every call. Pretext uses pure arithmetic.

```
import { prepare, layout } from '@chenglou/pretext'

// prepare() runs once — uses Canvas
const prepared = prepare(
  'The quick brown fox jumped.',
  '16px Inter'
);

// layout() is pure arithmetic
const { height, lineCount } = layout(
  prepared,
  containerWidth,
  lineHeight
); no reflow

// 1000 items = 0 reflows = ~0.05ms
// 500x faster, zero DOM access
```

```
// Forces browser layout on every iteration
const heights = items.map((item) => {
  const el = createElement(item.text);
  document.body.appendChild(el);

  // ← forces layout reflow here
  const h = el.getBoundingClientRect().height;
  reflow!

  document.body.removeChild(el);
  return h;
});

// 1000 items = 1000 reflows = ~94ms
// ≈ 6 dropped frames at 60fps
```

1

#### Segment the text

Normalize whitespace, apply Unicode line-break rules, and split the string into measurable units using the browser's own text segmentation.

2

#### Measure with Canvas

Feed each segment through Canvas `measureText()` to get real glyph advance widths from the font engine. Results are cached.

3

#### Pretext.js uses pure arithmetic

Given a container width, compute line breaks by summing segment widths. Multiply line count by line-height. Return height. No DOM, ever.

// capabilities

## Pretext.js capabilities: built for performance-critical cases.

Pretext is designed for developers building complex, text-heavy UIs where traditional DOM measurement has become the bottleneck. These are the capabilities that make it production-ready.

⚡

### Zero DOM reads

In Pretext, after prepare(), every layout() call is pure arithmetic. No getBoundingClientRect, no offsetHeight, no forced synchronous reflow — ever.

🔡

### Real font metrics

Pretext measures glyph widths using the browser's own Canvas font engine, not heuristics or lookup tables. The result matches what the browser would actually render.

🌍

### Multilingual by design

Pretext fully supports CJK, Arabic, Hebrew, Thai, Hindi, and Korean writing systems, including correct Unicode segmentation and bidirectional text handling.

📘

### TypeScript-native

Written in TypeScript from the ground up. Precise types for every function, parameter, and return value — no @types packages needed, no type gymnastics required.

♻️

### Reusable prepared handles

One prepare() call covers every container width. Compute heights for mobile, tablet, and desktop in three arithmetic operations from the same handle.

📦

### Zero runtime dependencies

No external packages, no polyfills, no surprises in your bundle. Pretext relies entirely on standard browser APIs available in every modern environment.

// demos

## Pretext.js in real scenarios.

Pretext shines most where traditional DOM measurement breaks down. These examples show Pretext solving real production challenges — from virtual scrolling to multilingual chat interfaces.

[All examples →](https://pretextjs.dev/pretext-demo)

[Virtual scroll](https://pretextjs.dev/pretext-demo/virtual-scroll)

[↑ 10,000 rows · no reflow](https://pretextjs.dev/pretext-demo/virtual-scroll)

### Variable-height virtual scroll

Performance

Render a list of 10,000 items with variable text heights, calculated entirely without DOM reads. Smooth scrolling at 60fps on any device.

View example →

[View original](https://pretextjs.dev/pretext-demo/virtual-scroll)### Pretext.js for AI chat bubbles

AI chat

How does pretext work?

It uses Canvas to measure glyphs, then pure math for layout…

No DOM access required at all.

UI component

Use Pretext to pre-compute bubble heights for streaming AI responses before they finish rendering. Eliminate shift and jumpiness in chat interfaces entirely.

View example →

[View original](https://pretextjs.dev/pretext-demo/chat-bubbles)### Multilingual content feed

i18n

人工智能の春 🌸

بدأت رحلة جديدة

AGI 시대가 열렸습니다

← 3 scripts · 1 layout pass

Internationalization

A social feed mixing Chinese, Arabic, Korean, and Latin text in a single virtualized list. Each script measured accurately, no special-casing required.

View example →

[View original](https://pretextjs.dev/pretext-demo/multilingual-feed)

## Install Pretext.js in three minutes.

Pretext is published on npm and ships with full TypeScript declarations. Install it with your package manager of choice, import the two functions you need, and you're ready to start measuring text without touching the DOM.

$npm install @chenglou/pretext

$pnpm add @chenglou/pretext

$bun add @chenglou/pretext

```
import { prepare, layout } from '@chenglou/pretext'

// Step 1: prepare once for a given text + font pair
const handle = prepare(
  'Hello, Pretext — no reflow needed.',
  '16px "Inter"'
);

// Step 2: layout at any width, instantly
const { height, lineCount } = layout(
  handle,
  400,  // container width in px
  24    // line height in px
);

console.log(height);    // → 48
console.log(lineCount); // → 2

// Step 3: reuse the handle for different widths
const narrow = layout(handle, 240, 24); // → 3 lines
```

// blog

## Pretext.js blog.

Deep dives into text rendering, browser performance, and how Pretext solves problems that developers run into every day — whether they know the root cause or not.

[All posts →](https://pretextjs.dev/blog)[GuideApr 2, 2026](https://pretextjs.dev/blog/pretext-meaning)

### Pretext Meaning: What Is Pretext and Why Developers Love It

What does pretext mean? From its Latin roots to the fastest JavaScript text layout engine — discover how Pretext computes layout before rendering, with community showcases and developer testimonials.

Read post →

[View original](https://pretextjs.dev/blog/pretext-meaning)### Chenglou Pretext: The Story Behind the Fastest JavaScript Text Layout Engine

StoryApr 2, 2026

How Cheng Lou went from the React core team to building Pretext at Midjourney — a pure JavaScript text layout engine that is 600x faster than DOM measurement.

Read post →

[View original](https://pretextjs.dev/blog/chenglou-pretext)### Pretext NPM: How to Install and Use the Pretext JavaScript & TypeScript Library

TutorialApr 2, 2026

Install Pretext from npm and start measuring text layout in JavaScript and TypeScript. Complete API walkthrough, framework examples, and real-world use cases.

Read post →

[View original](https://pretextjs.dev/blog/pretext-npm)

// next steps

## Try Pretext.js today.

Whether you're building a virtual scroll list, a code editor, an AI chat interface, or anything else where text height matters — Pretext gives you accurate measurements without the performance cost.

Pretext - Text measurement that never touches the DOM.