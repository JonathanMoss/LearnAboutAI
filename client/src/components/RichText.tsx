import { Fragment, type ReactNode } from 'react';

/**
 * Pure-React inline Markdown renderer (zero dangerouslySetInnerHTML).
 * Safely formats **bold** (including nested `code`), *italic*, and `inline code`.
 */
export function RichInline({ text }: { text: string }) {
  return <>{parseInline(text, 'r')}</>;
}

function parseInline(input: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Match order: `code` (so stars inside code like `sensor.*` aren't parsed as italic),
  // **bold** (allowing nested *italic* or `code`), or *italic* (non-space inner edges).
  const tokenRe = /`([^`]+?)`|\*\*((?:(?!\*\*).)+?)\*\*|(?<![A-Za-z0-9\\])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![A-Za-z0-9])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(input)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(input.slice(lastIndex, match.index));
    }

    if (match[1] !== undefined) {
      nodes.push(
        <code key={`${keyPrefix}-c-${idx++}`} className="inline-code">
          {match[1]}
        </code>
      );
    } else if (match[2] !== undefined) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`}>
          {parseInline(match[2], `${keyPrefix}-b${idx}`)}
        </strong>
      );
    } else if (match[3] !== undefined) {
      nodes.push(
        <em key={`${keyPrefix}-i-${idx++}`}>
          {parseInline(match[3], `${keyPrefix}-i${idx}`)}
        </em>
      );
    }

    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < input.length) {
    nodes.push(input.slice(lastIndex));
  }

  return nodes;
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

        // Walk lines inside the block to cleanly separate intro paragraphs from bullet/numbered lists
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
