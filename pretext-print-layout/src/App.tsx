import React, { useState, useEffect } from 'react';
import { Document } from './components/Document.js';

const SAMPLE_MARKDOWN = `# Book OCR Project Report

This report documents the Book OCR project as it stands after the structured workflow and PDF repair work. It covers the full arc of the project: the generic workflow runtime in \`scraper\`, the extraction of OCR into the separate \`book-ocr\` application, the high-quality OCR experiments for Report 794, the diagnosis of neighboring-page context bleed, the structured target-page-only pipeline, workflow-backed execution, figure extraction, PDF rendering, targeted page repair, and the manual validation loop we worked through today.

> [!summary]
> - The project began as a validation workload for a durable workflow runtime and became a complete OCR application for a 202-page scanned technical report.
> - The main architectural correction was the move from freeform Markdown OCR with neighboring page image context to target-page-only structured JSON plus deterministic Markdown rendering.

## 1. The problem the project solves

A scanned technical book is a difficult OCR target because its pages contain multiple kinds of information. Report 794, *Presentation Based User Interfaces*, includes ordinary prose, front matter, tables of contents, figure lists, diagrams, spreadsheet-like examples, interface screenshots, Common Lisp and Lisp Machine Lisp code listings, captions, page footers, and section headings.

| Question | Why it matters |
|---|---|
| Did every page run? | A final book artifact is incomplete if any page was skipped. |
| Did each model call see only the intended target page? | Page-boundary correctness is required for reliable figure extraction. |
| Can transient provider failures be retried? | Long OCR runs must survive TLS errors and rate limits. |

## 2. Repository layout

The workspace has two main repositories:

\`\`\`text
/home/manuel/workspaces/2026-05-20/book-ocr/scraper
/home/manuel/workspaces/2026-05-20/book-ocr/2026-05-20--book-ocr
\`\`\`

The \`scraper\` repository owns the generic workflow runtime:

\`\`\`common-lisp
(def-template-presentation-style HOST-INFO HOST nil
  ("Host "
   (:name nil)
   "  Time: "
   (:current-time digital-clock-no-border)
   ";  "
   (:load-averages host-info-load-averages))
 :horizontal-layout :border-box)
\`\`\`

### 2.1 Workflow runtime

The workflow runtime solves this class of problem by making work explicit. A run contains ops. Ops have kinds, queues, inputs, dependencies, retry policy, status, results, emitted child ops, and artifacts.

### 2.2 Structured OCR

The structured pipeline was designed to move model output to a safer boundary. Instead of asking the model to write final Markdown, the model returns JSON. Go code parses, repairs limited schema drift, validates, and renders Markdown deterministically.

## 3. Current state

The project has reached the stage where the architecture is sound and most remaining defects are local quality issues.

- A Lisp-outside-code audit that reports source pages and line numbers.
- A table/code image audit that reports suspicious image links by alt text.
- A visible-source-page review PDF mode.
- A runtime-level reset/reprocess operator.
`;

const REPORT_PATH = '/book-ocr-report.md';

export function App() {
  const [markdown, setMarkdown] = useState(SAMPLE_MARKDOWN);
  const [showEditor, setShowEditor] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadReport = async () => {
    setLoading(true);
    try {
      const resp = await fetch(REPORT_PATH);
      const text = await resp.text();
      setMarkdown(text);
    } catch (e) {
      console.error('Failed to load report:', e);
    }
    setLoading(false);
  };

  return (
    <div>
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: '#fff',
          borderBottom: '1px solid #e0e0e0',
          padding: '8px 20px',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          fontFamily: "'Inter', sans-serif",
          fontSize: '12px',
        }}
      >
        <strong>Pretext Print Layout</strong>
        <button onClick={() => setShowEditor(!showEditor)}>
          {showEditor ? 'Hide Editor' : 'Show Editor'}
        </button>
        <button onClick={loadReport} disabled={loading}>
          {loading ? 'Loading...' : 'Load Book OCR Report'}
        </button>
        <button onClick={() => window.print()}>Print / PDF</button>
      </div>

      {showEditor && (
        <div style={{ padding: '20px' }}>
          <textarea
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            style={{
              width: '100%',
              height: '300px',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '11px',
              padding: '12px',
              border: '1px solid #ccc',
              borderRadius: '4px',
            }}
          />
        </div>
      )}

      <Document markdown={markdown} />
    </div>
  );
}
