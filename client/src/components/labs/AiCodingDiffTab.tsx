import { Bug, CheckCircle2, Code2 } from 'lucide-react';
import { DIFF_LINES } from './aiCodingStudioData';

interface AiCodingDiffTabProps {
  flaggedIds: string[];
  onToggleLine: (id: string) => void;
}

export function AiCodingDiffTab({ flaggedIds, onToggleLine }: AiCodingDiffTabProps) {
  const totalBugs = DIFF_LINES.filter((l) => l.isBug).length;
  const bugsFound = DIFF_LINES.filter((l) => l.isBug && flaggedIds.includes(l.id));
  const nonBugsFlagged = DIFF_LINES.filter((l) => !l.isBug && flaggedIds.includes(l.id)).length;

  return (
    <div className="coding-panel">
      <p className="hint-text">
        An AI coding agent says &quot;Done and tests pass!&quot; Click the{' '}
        <strong>3 dangerous lines</strong> in this diff before approving the merge:
      </p>

      <div className="diff-viewer">
        {DIFF_LINES.map((line) => {
          const selected = flaggedIds.includes(line.id);
          return (
            <button
              key={line.id}
              type="button"
              className={`diff-line ${
                selected ? (line.isBug ? 'diff-bug-found' : 'diff-false-alarm') : ''
              }`}
              onClick={() => onToggleLine(line.id)}
            >
              <code>{line.code}</code>
              {selected && line.isBug && <span className="diff-tag good">✓ {line.bugLabel}</span>}
              {selected && !line.isBug && (
                <span className="diff-tag warn">Looks fine — click to unflag</span>
              )}
            </button>
          );
        })}
      </div>

      {bugsFound.length > 0 && (
        <div className="bug-notes">
          {bugsFound.map((b) => (
            <div key={b.id} className="callout tip compact">
              <strong>
                <Bug size={14} className="inline-icon" /> {b.bugLabel}:
              </strong>{' '}
              {b.fixHint}
            </div>
          ))}
        </div>
      )}

      <div className="lab-insight">
        {bugsFound.length === totalBugs && nonBugsFlagged === 0 ? (
          <>
            <CheckCircle2 size={16} className="text-good" />
            <p>
              <strong>Sharp Code Reviewer!</strong> You caught all 3 classic AI traps: slopsquatting
              dependency, SQL injection, and a gutted test assertion!
            </p>
          </>
        ) : (
          <>
            <Code2 size={16} />
            <p>
              Found {bugsFound.length} / {totalBugs} hidden traps in the AI diff.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
