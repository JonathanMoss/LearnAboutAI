export type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'bold'; children: InlineToken[] }
  | { kind: 'italic'; children: InlineToken[] };

export const MAX_INLINE_DEPTH = 4;

const INLINE_TOKEN_RE =
  /`([^`]+?)`|\*\*((?:(?!\*\*).)+?)\*\*|(?<![A-Za-z0-9\\])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![A-Za-z0-9])/g;

/**
 * Parses inline markdown (**bold**, *italic*, `code`) into a bounded AST.
 * Caps nesting depth to guarantee linear-bounded execution.
 */
export function parseRichInlineTokens(input: string, depth = 0): InlineToken[] {
  if (depth >= MAX_INLINE_DEPTH || input.length === 0) {
    return input.length > 0 ? [{ kind: 'text', value: input }] : [];
  }

  const tokens: InlineToken[] = [];
  const regex = new RegExp(INLINE_TOKEN_RE.source, 'g');
  let lastIndex = 0;

  for (let match = regex.exec(input); match !== null; match = regex.exec(input)) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', value: input.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined) {
      tokens.push({ kind: 'code', value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({
        kind: 'bold',
        children: parseRichInlineTokens(match[2], depth + 1),
      });
    } else if (match[3] !== undefined) {
      tokens.push({
        kind: 'italic',
        children: parseRichInlineTokens(match[3], depth + 1),
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ kind: 'text', value: input.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Flattens parsed tokens back to plain text (used to verify zero leaked markdown syntax).
 */
export function flattenInlineTokens(tokens: InlineToken[]): string {
  return tokens
    .map((tok) => {
      if (tok.kind === 'text' || tok.kind === 'code') return tok.value;
      return flattenInlineTokens(tok.children);
    })
    .join('');
}

export function stripRichInlineSyntax(input: string): string {
  return flattenInlineTokens(parseRichInlineTokens(input));
}
