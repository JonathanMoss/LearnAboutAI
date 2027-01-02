import { Fragment, type ReactNode } from 'react';
import { parseRichInlineTokens, type InlineToken } from '../utils/richInlineParser';

function renderTokens(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (tok.kind === 'text') return <Fragment key={key}>{tok.value}</Fragment>;
    if (tok.kind === 'code') {
      return (
        <code key={key} className="inline-code">
          {tok.value}
        </code>
      );
    }
    if (tok.kind === 'bold') {
      return <strong key={key}>{renderTokens(tok.children, `${key}-b`)}</strong>;
    }
    return <em key={key}>{renderTokens(tok.children, `${key}-i`)}</em>;
  });
}

/**
 * Pure-React inline Markdown renderer (zero dangerouslySetInnerHTML).
 * Safely formats **bold** (including nested `code`), *italic*, and `inline code`.
 */
export function RichInline({ text }: { text: string }) {
  return <>{renderTokens(parseRichInlineTokens(text), 'r')}</>;
}

/**
 * Renders multi-paragraph lesson prose with proper <p>, <ul>, <ol>, and inline formatting.
 */
export function RichBlocks({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n\n+/);

  return (
    <>
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n').filter((l) => l.trim().length > 0);
        if (lines.length === 0) return null;

        const segments: Array<
          | { kind: 'p'; lines: string[] }
          | { kind: 'ul'; items: Array<{ text: string; sub: boolean }> }
          | { kind: 'ol'; items: string[] }
        > = [];

        for (const rawLine of lines) {
          const bulletMatch = rawLine.match(/^(\s*)[•\-*]\s+(.+)$/);
          const orderedMatch = rawLine.match(/^\s*\d+\.\s+(.+)$/);

          if (bulletMatch) {
            const sub = bulletMatch[1].length >= 2;
            const last = segments[segments.length - 1];
            if (last && last.kind === 'ul') {
              last.items.push({ text: bulletMatch[2], sub });
            } else {
              segments.push({ kind: 'ul', items: [{ text: bulletMatch[2], sub }] });
            }
          } else if (orderedMatch) {
            const last = segments[segments.length - 1];
            if (last && last.kind === 'ol') {
              last.items.push(orderedMatch[1]);
            } else {
              segments.push({ kind: 'ol', items: [orderedMatch[1]] });
            }
          } else {
            const last = segments[segments.length - 1];
            if (last && last.kind === 'p') {
              last.lines.push(rawLine.trim());
            } else {
              segments.push({ kind: 'p', lines: [rawLine.trim()] });
            }
          }
        }

        return (
          <Fragment key={`blk-${bIdx}`}>
            {segments.map((seg, sIdx) => {
              if (seg.kind === 'ul') {
                return (
                  <ul key={`s-${bIdx}-${sIdx}`} className="prose-list">
                    {seg.items.map((item, i) => (
                      <li key={i} className={item.sub ? 'sub-item' : undefined}>
                        <RichInline text={item.text} />
                      </li>
                    ))}
                  </ul>
                );
              }
              if (seg.kind === 'ol') {
                return (
                  <ol key={`s-${bIdx}-${sIdx}`} className="prose-list">
                    {seg.items.map((item, i) => (
                      <li key={i}>
                        <RichInline text={item} />
                      </li>
                    ))}
                  </ol>
                );
              }
              return (
                <p key={`s-${bIdx}-${sIdx}`}>
                  {seg.lines.map((line, lIdx) => (
                    <Fragment key={lIdx}>
                      {lIdx > 0 && <br />}
                      <RichInline text={line} />
                    </Fragment>
                  ))}
                </p>
              );
            })}
          </Fragment>
        );
      })}
    </>
  );
}
