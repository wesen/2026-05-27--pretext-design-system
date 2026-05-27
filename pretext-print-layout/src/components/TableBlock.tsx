import React from 'react';
import type { TableBlock as TableBlockType } from '../input/content-model.js';
import { InlineContentRenderer } from './ProseBlock.js';
import { COLORS } from '../theme/tokens.js';

interface TableBlockProps {
  block: TableBlockType;
  style: React.CSSProperties;
}

export function TableBlockComponent({ block, style }: TableBlockProps) {
  const headerRow = block.rows[0];
  const dataRows = block.rows.slice(1);

  return (
    <div className="table-block" style={{ ...style, overflow: 'hidden' }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse' as const,
          fontFamily: "'Newsreader', Georgia, serif",
          fontSize: '9.5px',
          lineHeight: '14px',
        }}
      >
        <thead>
          <tr style={{ borderBottom: `2px solid ${COLORS.border}` }}>
            {headerRow?.cells.map((cell, i) => (
              <th
                key={i}
                style={{
                  textAlign: block.columns[i]?.align ?? 'left',
                  padding: '8px 6px',
                  fontWeight: 700,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '9px',
                  letterSpacing: '0.02em',
                  textTransform: 'uppercase' as const,
                }}
              >
                <InlineContentRenderer content={cell.inlineContent} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dataRows.map((row, rowIdx) => (
            <tr
              key={rowIdx}
              style={{
                borderBottom:
                  rowIdx < dataRows.length - 1 ? `1px solid ${COLORS.borderLight}` : 'none',
              }}
            >
              {row.cells.map((cell, cellIdx) => (
                <td
                  key={cellIdx}
                  style={{
                    textAlign: block.columns[cellIdx]?.align ?? 'left',
                    padding: '6px',
                    verticalAlign: 'top' as const,
                  }}
                >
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
