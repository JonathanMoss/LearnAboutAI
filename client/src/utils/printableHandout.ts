import type { ModuleDefinition, ReadingLevel } from '@learn-about-ai/shared';
import { CURRICULUM_VERIFIED_DATE, MODULE_REFERENCES } from '@learn-about-ai/shared';
import { escapeHtml, renderMarkdownToHtml } from '@learn-about-ai/shared';

export function buildModuleStudyGuide(mod: ModuleDefinition, level: ReadingLevel): string {
  const refs = mod.references ?? MODULE_REFERENCES[mod.id] ?? [];
  const sectionsMd = mod.sections
    .map(
      (s, i) => `## ${i + 1}. ${s.title}
*${s.tagline}*

${s.body[level]}

> **Key Takeaway:** ${s.keyTakeaway[level]}

- **Real-World Example:** ${s.realWorldExample}
`
    )
    .join('\n');

  const refsMd =
    refs.length > 0
      ? `\n## Verified Primary Sources & Further Reading\n${refs
          .map((r) => `- [${r.title}](${r.url}) — ${r.note}`)
          .join('\n')}\n`
      : '';

  return `# Module ${mod.order}: ${mod.title}
**Reading Depth:** ${level.toUpperCase()} • **Badge:** ${mod.badgeName} • **Verified:** ${CURRICULUM_VERIFIED_DATE}

${mod.subtitle}

---

${sectionsMd}
## Hands-On Interactive Lab
**${mod.labTitle}** — ${mod.labGoal}
${refsMd}
---
*Exported from LearnAboutAI — Family AI Academy*
`;
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mime = 'text/markdown;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const PRINT_STYLES = `
  @page { margin: 16mm; }
  * { box-sizing: border-box; }
  body {
    font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    max-width: 840px; margin: 24px auto 48px; padding: 0 24px;
    color: #0f172a; background: #ffffff; line-height: 1.62; font-size: 14.5px;
  }
  .print-bar {
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    padding: 12px 16px; background: #eef2ff; border: 1px solid #c7d2fe;
    border-radius: 12px; margin-bottom: 24px;
  }
  .print-bar strong { color: #312e81; font-size: 14px; }
  .print-bar button {
    background: #4f46e5; color: #ffffff; border: none; padding: 8px 16px;
    border-radius: 8px; font-weight: 700; font-size: 13.5px; cursor: pointer;
  }
  .print-bar button:hover { background: #4338ca; }
  article h1 { font-size: 26px; line-height: 1.25; margin: 0 0 8px; color: #0f172a; border-bottom: 3px solid #6366f1; padding-bottom: 10px; }
  article h2 { font-size: 18px; margin: 24px 0 8px; color: #1e1b4b; page-break-after: avoid; }
  article h3 { font-size: 15.5px; margin: 18px 0 6px; color: #334155; page-break-after: avoid; }
  article p { margin: 0 0 11px; }
  article hr { border: none; border-top: 1px solid #e2e8f0; margin: 20px 0; }
  article ul, article ol { margin: 0 0 14px; padding-left: 22px; }
  article li { margin-bottom: 6px; }
  article li.sub-item { margin-left: 18px; list-style-type: circle; }
  article li.task-item { list-style: none; margin-left: -18px; display: flex; gap: 8px; align-items: baseline; }
  .task-box { font-size: 16px; color: #4f46e5; line-height: 1; }
  article blockquote { margin: 12px 0 16px; padding: 10px 14px; border-left: 4px solid #6366f1; background: #f8fafc; border-radius: 0 8px 8px 0; color: #1e293b; }
  article code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.88em; background: #f1f5f9; padding: 2px 5px; border-radius: 4px; color: #312e81; }
  article pre.md-code { background: #0f172a; color: #f8fafc; padding: 12px 14px; border-radius: 9px; overflow-x: auto; margin: 10px 0 16px; white-space: pre-wrap; page-break-inside: avoid; }
  article pre.md-code code { background: transparent; color: inherit; padding: 0; font-size: 12.5px; }
  article table { width: 100%; border-collapse: collapse; margin: 12px 0 18px; font-size: 13px; page-break-inside: avoid; }
  article th, article td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
  article th { background: #f1f5f9; font-weight: 700; color: #0f172a; }
  article tr:nth-child(even) td { background: #f8fafc; }
  article a { color: #4f46e5; text-decoration: none; font-weight: 600; }
  @media print {
    .print-bar { display: none; }
    body { margin: 0; padding: 0; max-width: none; }
    article pre.md-code { background: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1; }
  }
`;

export function openPrintableHandout(title: string, markdownContent: string): void {
  const renderedHtml = renderMarkdownToHtml(markdownContent);
  const safeTitle = escapeHtml(title);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${safeTitle} — LearnAboutAI Handout</title>
<style>${PRINT_STYLES}</style>
</head>
<body>
  <div class="print-bar">
    <strong>🧠 LearnAboutAI — Formatted Printable Guide</strong>
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <article>${renderedHtml}</article>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
