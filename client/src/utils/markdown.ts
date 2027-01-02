export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderInlineMarkdown(raw: string): string {
  const codeSpans: string[] = [];
  let text = escapeHtml(raw);

  // Protect inline code spans first so bold/italic/link rules don't touch code
  text = text.replace(/`([^`]+)`/g, (_m, code: string) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${code}</code>`);
    return `%%CODE_SPAN_${idx}%%`;
  });

  // Links [label](https://...) — disallow quotes/spaces in href
  text = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s"'<>)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  // Bold **text**
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic *text*
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  // Restore inline code spans
  text = text.replace(/%%CODE_SPAN_(\d+)%%/g, (_m, i: string) => codeSpans[Number(i)] ?? '');
  return text;
}

function parsePipeRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function consumeFencedCode(lines: string[], start: number): { html: string; nextIndex: number } {
  const lang = escapeHtml(lines[start].trim().slice(3).trim());
  const codeLines: string[] = [];
  let i = start + 1;
  while (i < lines.length && !lines[i].trim().startsWith('```')) {
    codeLines.push(lines[i]);
    i += 1;
  }
  const attr = lang ? ` data-lang="${lang}"` : '';
  return {
    html: `<pre class="md-code"${attr}><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`,
    nextIndex: i + 1,
  };
}

function consumeTable(lines: string[], start: number): { html: string; nextIndex: number } {
  const headers = parsePipeRow(lines[start]);
  let i = start + 2;
  const rows: string[][] = [];
  while (i < lines.length && lines[i].trim().startsWith('|')) {
    rows.push(parsePipeRow(lines[i]));
    i += 1;
  }
  const thead = `<thead><tr>${headers.map((h) => `<th>${renderInlineMarkdown(h)}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${rows
    .map((r) => `<tr>${r.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`)
    .join('')}</tbody>`;
  return { html: `<table>${thead}${tbody}</table>`, nextIndex: i };
}

function consumeUnorderedList(lines: string[], start: number): { html: string; nextIndex: number } {
  const items: string[] = [];
  let i = start;
  while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
    const isIndented = /^\s{2,}/.test(lines[i]);
    const content = lines[i].replace(/^\s*[-*•]\s+/, '');
    const checkMatch = content.match(/^\[([ xX])\]\s+(.+)$/);
    if (checkMatch) {
      const checked = checkMatch[1].toLowerCase() === 'x';
      items.push(
        `<li class="task-item"><span class="task-box">${checked ? '☑' : '☐'}</span><span>${renderInlineMarkdown(checkMatch[2])}</span></li>`
      );
    } else {
      items.push(`<li${isIndented ? ' class="sub-item"' : ''}>${renderInlineMarkdown(content)}</li>`);
    }
    i += 1;
  }
  return { html: `<ul>${items.join('')}</ul>`, nextIndex: i };
}

function consumeOrderedList(lines: string[], start: number): { html: string; nextIndex: number } {
  const items: string[] = [];
  let i = start;
  while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
    const content = lines[i].replace(/^\s*\d+\.\s+/, '');
    items.push(`<li>${renderInlineMarkdown(content)}</li>`);
    i += 1;
  }
  return { html: `<ol>${items.join('')}</ol>`, nextIndex: i };
}

function consumeBlockquote(lines: string[], start: number): { html: string; nextIndex: number } {
  const quoteLines: string[] = [];
  let i = start;
  while (i < lines.length && lines[i].trim().startsWith('>')) {
    quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
    i += 1;
  }
  return {
    html: `<blockquote>${quoteLines.map(renderInlineMarkdown).join('<br />')}</blockquote>`,
    nextIndex: i,
  };
}

function consumeParagraph(lines: string[], start: number): { html: string; nextIndex: number } {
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
  return { html: `<p>${paraLines.map(renderInlineMarkdown).join(' ')}</p>`, nextIndex: i };
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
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
      out.push(res.html);
      i = res.nextIndex;
    } else if (/^---+$/.test(trimmed)) {
      out.push('<hr />');
      i += 1;
    } else if (/^(#{1,3})\s+(.+)$/.test(trimmed)) {
      const match = trimmed.match(/^(#{1,3})\s+(.+)$/)!;
      out.push(`<h${match[1].length}>${renderInlineMarkdown(match[2])}</h${match[1].length}>`);
      i += 1;
    } else if (trimmed.startsWith('>')) {
      const res = consumeBlockquote(lines, i);
      out.push(res.html);
      i = res.nextIndex;
    } else if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
      const res = consumeTable(lines, i);
      out.push(res.html);
      i = res.nextIndex;
    } else if (/^\s*[-*•]\s+/.test(line)) {
      const res = consumeUnorderedList(lines, i);
      out.push(res.html);
      i = res.nextIndex;
    } else if (/^\s*\d+\.\s+/.test(line)) {
      const res = consumeOrderedList(lines, i);
      out.push(res.html);
      i = res.nextIndex;
    } else {
      const res = consumeParagraph(lines, i);
      out.push(res.html);
      i = res.nextIndex;
    }
  }

  return out.join('\n');
}
