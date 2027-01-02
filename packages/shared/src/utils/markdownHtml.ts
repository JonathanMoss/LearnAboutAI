import {
  type InlineToken,
  type MarkdownBlock,
  parseMarkdownBlocks,
  parseRichInlineTokens,
} from './markdownAst.js';

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInlineTokensToHtml(tokens: InlineToken[]): string {
  return tokens
    .map((tok) => {
      switch (tok.kind) {
        case 'text':
          return escapeHtml(tok.value);
        case 'code':
          return `<code>${escapeHtml(tok.value)}</code>`;
        case 'link':
          return `<a href="${escapeHtml(tok.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tok.label)}</a>`;
        case 'bold':
          return `<strong>${renderInlineTokensToHtml(tok.children)}</strong>`;
        case 'italic':
          return `<em>${renderInlineTokensToHtml(tok.children)}</em>`;
      }
    })
    .join('');
}

export function renderInlineMarkdown(raw: string): string {
  return renderInlineTokensToHtml(parseRichInlineTokens(raw));
}

function renderBlockToHtml(block: MarkdownBlock): string {
  switch (block.kind) {
    case 'hr':
      return '<hr />';
    case 'heading':
      return `<h${block.level}>${renderInlineMarkdown(block.text)}</h${block.level}>`;
    case 'codeBlock': {
      const attr = block.lang ? ` data-lang="${escapeHtml(block.lang)}"` : '';
      return `<pre class="md-code"${attr}><code>${escapeHtml(block.code)}</code></pre>`;
    }
    case 'blockquote':
      return `<blockquote>${block.lines.map(renderInlineMarkdown).join('<br />')}</blockquote>`;
    case 'table': {
      const thead = `<thead><tr>${block.headers.map((h) => `<th>${renderInlineMarkdown(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${block.rows
        .map(
          (r) => `<tr>${r.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`
        )
        .join('')}</tbody>`;
      return `<table>${thead}${tbody}</table>`;
    }
    case 'ul': {
      const items = block.items.map((item) => {
        if (item.checked !== undefined) {
          return `<li class="task-item"><span class="task-box">${item.checked ? '☑' : '☐'}</span><span>${renderInlineMarkdown(item.text)}</span></li>`;
        }
        return `<li${item.sub ? ' class="sub-item"' : ''}>${renderInlineMarkdown(item.text)}</li>`;
      });
      return `<ul>${items.join('')}</ul>`;
    }
    case 'ol':
      return `<ol>${block.items.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('')}</ol>`;
    case 'paragraph':
      return `<p>${block.lines.map(renderInlineMarkdown).join(' ')}</p>`;
  }
}

export function renderMarkdownToHtml(markdown: string): string {
  return parseMarkdownBlocks(markdown).map(renderBlockToHtml).join('\n');
}
