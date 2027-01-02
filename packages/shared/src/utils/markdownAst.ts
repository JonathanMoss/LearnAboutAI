export type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'link'; label: string; href: string }
  | { kind: 'bold'; children: InlineToken[] }
  | { kind: 'italic'; children: InlineToken[] };

export interface UnorderedListItem {
  text: string;
  sub: boolean;
  checked?: boolean;
}

export type MarkdownBlock =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'hr' }
  | { kind: 'codeBlock'; lang: string; code: string }
  | { kind: 'blockquote'; lines: string[] }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'ul'; items: UnorderedListItem[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'paragraph'; lines: string[] };

export const MAX_INLINE_DEPTH = 4;

const INLINE_TOKEN_RE =
  /`([^`]+?)`|\[([^\]]+)\]\((https?:\/\/[^\s"'<>)]+)\)|\*\*((?:(?!\*\*).)+?)\*\*|(?<![A-Za-z0-9\\])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![A-Za-z0-9])/g;

/**
 * Parses inline markdown (`code`, [links](https://...), **bold**, *italic*) into a bounded AST.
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
    } else if (match[2] !== undefined && match[3] !== undefined) {
      tokens.push({ kind: 'link', label: match[2], href: match[3] });
    } else if (match[4] !== undefined) {
      tokens.push({ kind: 'bold', children: parseRichInlineTokens(match[4], depth + 1) });
    } else if (match[5] !== undefined) {
      tokens.push({ kind: 'italic', children: parseRichInlineTokens(match[5], depth + 1) });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ kind: 'text', value: input.slice(lastIndex) });
  }

  return tokens;
}

export function flattenInlineTokens(tokens: InlineToken[]): string {
  return tokens
    .map((tok) => {
      if (tok.kind === 'text' || tok.kind === 'code') return tok.value;
      if (tok.kind === 'link') return tok.label;
      return flattenInlineTokens(tok.children);
    })
    .join('');
}

export function stripRichInlineSyntax(input: string): string {
  return flattenInlineTokens(parseRichInlineTokens(input));
}

function parsePipeRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function consumeFencedCode(lines: string[], start: number): { block: MarkdownBlock; next: number } {
  const lang = lines[start].trim().slice(3).trim();
  const codeLines: string[] = [];
  let i = start + 1;
  while (i < lines.length && !lines[i].trim().startsWith('```')) {
    codeLines.push(lines[i]);
    i += 1;
  }
  return { block: { kind: 'codeBlock', lang, code: codeLines.join('\n') }, next: i + 1 };
}

function consumeTable(lines: string[], start: number): { block: MarkdownBlock; next: number } {
  const headers = parsePipeRow(lines[start]);
  let i = start + 2;
  const rows: string[][] = [];
  while (i < lines.length && lines[i].trim().startsWith('|')) {
    rows.push(parsePipeRow(lines[i]));
    i += 1;
  }
  return { block: { kind: 'table', headers, rows }, next: i };
}

function consumeUnorderedList(
  lines: string[],
  start: number
): { block: MarkdownBlock; next: number } {
  const items: UnorderedListItem[] = [];
  let i = start;
  while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
    const sub = /^\s{2,}/.test(lines[i]);
    const content = lines[i].replace(/^\s*[-*•]\s+/, '');
    const checkMatch = content.match(/^\[([ xX])\]\s+(.+)$/);
    if (checkMatch) {
      items.push({ text: checkMatch[2], sub, checked: checkMatch[1].toLowerCase() === 'x' });
    } else {
      items.push({ text: content, sub });
    }
    i += 1;
  }
  return { block: { kind: 'ul', items }, next: i };
}

function consumeOrderedList(
  lines: string[],
  start: number
): { block: MarkdownBlock; next: number } {
  const items: string[] = [];
  let i = start;
  while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
    items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
    i += 1;
  }
  return { block: { kind: 'ol', items }, next: i };
}

function consumeBlockquote(lines: string[], start: number): { block: MarkdownBlock; next: number } {
  const quoteLines: string[] = [];
  let i = start;
  while (i < lines.length && lines[i].trim().startsWith('>')) {
    quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
    i += 1;
  }
  return { block: { kind: 'blockquote', lines: quoteLines }, next: i };
}

function consumeParagraph(lines: string[], start: number): { block: MarkdownBlock; next: number } {
  const paraLines: string[] = [];
  let i = start;
  while (
    i < lines.length &&
    lines[i].trim() !== '' &&
    !/^(#{1,3}\s|```|---+$|>|\||\s*[-*•]\s+|\s*\d+\.\s+)/.test(lines[i].trim())
  ) {
    paraLines.push(lines[i].trim());
    i += 1;
  }
  return { block: { kind: 'paragraph', lines: paraLines }, next: i };
}

/**
 * Parses block-level Markdown into a unified AST shared by React and printable HTML renderers.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const res = consumeFencedCode(lines, i);
      blocks.push(res.block);
      i = res.next;
    } else if (/^---+$/.test(trimmed)) {
      blocks.push({ kind: 'hr' });
      i += 1;
    } else if (/^(#{1,3})\s+(.+)$/.test(trimmed)) {
      const match = trimmed.match(/^(#{1,3})\s+(.+)$/)!;
      blocks.push({ kind: 'heading', level: match[1].length as 1 | 2 | 3, text: match[2] });
      i += 1;
    } else if (trimmed.startsWith('>')) {
      const res = consumeBlockquote(lines, i);
      blocks.push(res.block);
      i = res.next;
    } else if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())
    ) {
      const res = consumeTable(lines, i);
      blocks.push(res.block);
      i = res.next;
    } else if (/^\s*[-*•]\s+/.test(line)) {
      const res = consumeUnorderedList(lines, i);
      blocks.push(res.block);
      i = res.next;
    } else if (/^\s*\d+\.\s+/.test(line)) {
      const res = consumeOrderedList(lines, i);
      blocks.push(res.block);
      i = res.next;
    } else {
      const res = consumeParagraph(lines, i);
      blocks.push(res.block);
      i = res.next;
    }
  }

  return blocks;
}
