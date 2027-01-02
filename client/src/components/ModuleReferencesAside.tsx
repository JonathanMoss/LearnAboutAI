import { CURRICULUM_VERIFIED_DATE } from '@learn-about-ai/shared';
import type { ReferenceLink } from '@learn-about-ai/shared';
import { ExternalLink, ShieldCheck } from 'lucide-react';

export function ModuleReferencesAside({
  references,
  lastReviewed,
}: {
  references: ReferenceLink[];
  lastReviewed?: string;
}) {
  if (references.length === 0) return null;

  return (
    <aside className="references-card" aria-label="Verified primary sources">
      <div className="references-head">
        <span>
          <ShieldCheck size={15} className="inline-icon" />{' '}
          <strong>Verified Sources &amp; Further Reading</strong>
        </span>
        <span className="muted-tag">
          Curriculum reviewed: {lastReviewed ?? CURRICULUM_VERIFIED_DATE}
        </span>
      </div>
      <ul className="references-list">
        {references.map((ref) => (
          <li key={ref.url}>
            <a href={ref.url} target="_blank" rel="noopener noreferrer">
              {ref.title} <ExternalLink size={12} className="inline-icon" />
            </a>
            <span className="muted"> — {ref.note}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
