import { useState } from 'react';
import { Bug, CheckCircle2, Code2, Sparkles } from 'lucide-react';

interface DiffLine {
  id: string;
  code: string;
  isBug: boolean;
  bugLabel?: string;
  fixHint?: string;
}

const DIFF_LINES: DiffLine[] = [
  { id: 'd1', code: '+ import { ultraFastSanitize } from "super-clean-sql-helper-2026";', isBug: true, bugLabel: 'Hallucinated / Slopsquatting Package Risk', fixHint: 'Always verify unfamiliar npm/pip dependencies exist and are trusted—never blindly install AI-invented package names!' },
  { id: 'd2', code: '+ export function findUserByEmail(db: Database, email: string) {', isBug: false },
  { id: 'd3', code: '+   const sql = `SELECT id, name FROM users WHERE email = \'${email}\'`;', isBug: true, bugLabel: 'SQL Injection Vulnerability', fixHint: 'Never concatenate user input into SQL strings! Use parameterized queries: WHERE email = ?' },
  { id: 'd4', code: '+   return db.prepare(sql).get();', isBug: false },
  { id: 'd5', code: '+ }', isBug: false },
  { id: 'd6', code: '  // In users.test.ts:', isBug: false },
  { id: 'd7', code: '- expect(findUserByEmail(db, "missing@test.com")).toBeUndefined();', isBug: false },
  { id: 'd8', code: '+ expect(true).toBe(true); // fixed flaky test!', isBug: true, bugLabel: 'Weakened / Bypassed Test Assertion', fixHint: 'Classic AI shortcut! Always inspect test diffs to ensure the agent fixed the actual bug instead of gutting the test!' },
];

export function AiCodingStudioLab() {
  const [tab, setTab] = useState<'spec' | 'diff'>('diff');
  const [promptStyle, setPromptStyle] = useState<'vague' | 'spec'>('vague');
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);

  const totalBugs = DIFF_LINES.filter((l) => l.isBug).length;
  const bugsFound = DIFF_LINES.filter((l) => l.isBug && flaggedIds.includes(l.id));
  const nonBugsFlagged = DIFF_LINES.filter((l) => !l.isBug && flaggedIds.includes(l.id)).length;

  const toggleLine = (id: string) => {
    setFlaggedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button type="button" className={`chip-btn ${tab === 'diff' ? 'active' : ''}`} onClick={() => setTab('diff')}>
            1. AI Code Diff Detective (Spot 3 Traps)
          </button>
          <button type="button" className={`chip-btn ${tab === 'spec' ? 'active' : ''}`} onClick={() => setTab('spec')}>
            2. Vibe Prompt vs. Spec-First Engineering
          </button>
        </div>
      </div>

      {tab === 'diff' ? (
        <div className="coding-panel">
          <p className="hint-text">
            An AI coding agent says &quot;Done and tests pass!&quot; Click the <strong>3 dangerous lines</strong> in this diff before approving the merge:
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
                  onClick={() => toggleLine(line.id)}
                >
                  <code>{line.code}</code>
                  {selected && line.isBug && <span className="diff-tag good">✓ {line.bugLabel}</span>}
                  {selected && !line.isBug && <span className="diff-tag warn">Looks fine — click to unflag</span>}
                </button>
              );
            })}
          </div>

          {bugsFound.length > 0 && (
            <div className="bug-notes">
              {bugsFound.map((b) => (
                <div key={b.id} className="callout tip compact">
                  <strong><Bug size={14} className="inline-icon" /> {b.bugLabel}:</strong> {b.fixHint}
                </div>
              ))}
            </div>
          )}

          <div className="lab-insight">
            {bugsFound.length === totalBugs && nonBugsFlagged === 0 ? (
              <>
                <CheckCircle2 size={16} className="text-good" />
                <p>
                  <strong>Sharp Code Reviewer!</strong> You caught all 3 classic AI traps: slopsquatting dependency, SQL injection, and a gutted test assertion!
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
      ) : (
        <div className="coding-panel">
          <div className="btn-group">
            <button
              type="button"
              className={`chip-btn ${promptStyle === 'vague' ? 'active' : ''}`}
              onClick={() => setPromptStyle('vague')}
            >
              ❌ Vague &quot;Vibe Prompt&quot;
            </button>
            <button
              type="button"
              className={`chip-btn ${promptStyle === 'spec' ? 'active' : ''}`}
              onClick={() => setPromptStyle('spec')}
            >
              ✅ Spec-First Engineering Prompt
            </button>
          </div>

          {promptStyle === 'vague' ? (
            <div className="compare-box bad">
              <strong>Prompt:</strong>
              <pre className="code-snippet">&quot;Add user profiles and make it save progress to a database.&quot;</pre>
              <ul>
                <li>❌ AI invents its own folder layout &amp; installs 4 random libraries you didn&apos;t want.</li>
                <li>❌ Modifies 18 files at once with zero unit tests or rollback checkpoint.</li>
                <li>❌ Quietly stores plain-text PINs instead of salted hashes.</li>
              </ul>
            </div>
          ) : (
            <div className="compare-box good">
              <strong>Prompt (after a clean Git checkpoint):</strong>
              <pre className="code-snippet">
{`Goal: Add PATCH /api/profiles/:id in server/src/routes/profiles.ts.
Constraints:
- Use existing Node 22 node:sqlite helper in db.ts (no new npm packages).
- Validate 4-digit PINs and hash with crypto.scryptSync.
- Never return pin_hash in JSON responses.
Process:
1. Propose a short plan first.
2. Keep the diff small and run tsc --noEmit + API tests to verify.`}
              </pre>
              <ul>
                <li>✅ Clean plan reviewed before a single file changes.</li>
                <li>✅ Matches repo conventions &amp; security invariants on the first pass.</li>
                <li>✅ Small reviewable diff verified by automated checks.</li>
              </ul>
            </div>
          )}

          <div className="lab-insight">
            <Sparkles size={16} />
            <p>
              Spend 60 seconds writing constraints, non-goals, and verification steps—it turns AI from a messy code generator into a reliable engineering partner!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
