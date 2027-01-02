import { Fragment, type ReactNode } from 'react';
import {
  type InlineToken,
  parseMarkdownBlocks,
  parseRichInlineTokens,
} from '@learn-about-ai/shared';

function renderTokens(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (tok.kind) {
      case 'text':
        return <Fragment key={key}>{tok.value}</Fragment>;
      case 'code':
        return (
          <code key={key} className="inline-code">
            {tok.value}
          </code>
        );
      case 'link':
        return (
          <a key={key} href={tok.href} target="_blank" rel="noopener noreferrer">
            {tok.label}
          </a>
        );
      case 'bold':
        return <strong key={key}>{renderTokens(tok.children, `${key}-b`)}</strong>;
      case 'italic':
        return <em key={key}>{renderTokens(tok.children, `${key}-i`)}</em>;
    }
  });
}

/**
 * Pure-React inline Markdown renderer powered by the shared AST (zero dangerouslySetInnerHTML).
 */
export function RichInline({ text }: { text: string }) {
  return <>{renderTokens(parseRichInlineTokens(text), 'r')}</>;
}

/**
 * Renders multi-paragraph lesson prose using the shared block AST.
 */
export function RichBlocks({ text }: { text: string }) {
  const blocks = parseMarkdownBlocks(text);

  return (
    <>
      {blocks.map((block, bIdx) => {
        const key = `blk-${bIdx}`;
        switch (block.kind) {
          case 'ul':
            return (
              <ul key={key} className="prose-list">
                {block.items.map((item, i) => (
                  <li key={i} className={item.sub ? 'sub-item' : undefined}>
                    <RichInline text={item.text} />
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={key} className="prose-list">
                {block.items.map((item, i) => (
                  <li key={i}>
                    <RichInline text={item} />
                  </li>
                ))}
              </ol>
            );
          case 'paragraph':
            return (
              <p key={key}>
                {block.lines.map((line, lIdx) => (
                  <Fragment key={lIdx}>
                    {lIdx > 0 && <br />}
                    <RichInline text={line} />
                  </Fragment>
                ))}
              </p>
            );
          default:
            return null;
        }
      })}
    </>
  );
}
