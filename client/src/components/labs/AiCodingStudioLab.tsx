import { useMemo, useState } from 'react';
import { AlertTriangle, Bug, Check, CheckCircle2, Code2, Copy, ShieldCheck, Sparkles } from 'lucide-react';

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

type DevScenarioId = 'api' | 'bugfix' | 'refactor';

const DEV_SCENARIOS: Record<
  DevScenarioId,
  {
    label: string;
    goal: string;
    files: string;
    criteria: string;
    constraints: string;
    unitTests: string;
    integrationTests: string;
    tddRule: string;
    staticGates: string;
  }
> = {
  api: {
    label: 'New Feature: Profile PIN Lock API',
    goal: 'Add POST /api/profiles/:id/verify-pin to verify optional 4-digit family profile PINs.',
    files: 'Follow existing Express + node:sqlite patterns in server/src/routes/profiles.ts and server/src/db.ts.',
    criteria: 'Returns { valid: true } on exact match or PIN-less profile, { valid: false } on mismatch, and 404 if profile does not exist.',
    constraints: 'Do NOT add npm packages. Hash PINs with salted crypto.scryptSync, compare with timingSafeEqual, and NEVER expose pin_hash in JSON responses.',
    unitTests: 'Unit tests covering PIN format validation (empty, 3 digits, 5 digits, letters, valid 4 digits) and constant-time hash verification.',
    integrationTests: 'Integration tests against a temporary SQLite DB verifying 201 create, 200 valid/invalid PIN, 404 unknown ID, and confirming pin_hash is absent from GET /api/profiles.',
    tddRule: 'Do not mock away crypto or SQLite for integration tests; never weaken or delete assertions to make tests pass.',
    staticGates: 'Run `npm --prefix server run build` (strict tsc) and the full test suite; report exact command outputs.',
  },
  bugfix: {
    label: 'Bug Fix: Split-Bill Rounding Loss',
    goal: 'Fix splitTotalCents(totalCents, people) so splitting $10.00 three ways distributes the remainder penny instead of losing $0.01.',
    files: 'Target only client/src/utils/billing.ts and client/src/utils/billing.test.ts.',
    criteria: 'Sum of returned shares ALWAYS equals totalCents exactly, with shares differing by at most 1 cent.',
    constraints: 'Keep function pure and synchronous. Do NOT change the exported function signature or introduce floating-point math.',
    unitTests: 'Boundary & edge tests: $0.00, $0.01, negative totals (throw ValidationError), 1 person, 3 people ($10.00 -> [334, 333, 333]), and large totals.',
    integrationTests: 'Verify checkout summary component renders formatted currency totals matching exact cent sums.',
    tddRule: 'Red-Green TDD: First add a failing test for splitTotalCents(1000, 3) and show it fails; then apply the minimal fix and re-run.',
    staticGates: 'Run `tsc --noEmit` and `npm test` and show the clean git diff.',
  },
  refactor: {
    label: 'Refactor: Extract Markdown Renderer',
    goal: 'Extract renderMarkdownToHtml() from resources.ts into a dedicated tested module without changing Print/PDF behavior.',
    files: 'Touch only client/src/data/resources.ts, new client/src/utils/markdown.ts, and client/scripts/verify-curriculum.ts.',
    criteria: 'All headings, tables, code blocks, checklists, and links render identically with XSS HTML escaping preserved.',
    constraints: 'Zero new third-party dependencies. Pure behavior-preserving refactor—do not redesign unrelated UI components.',
    unitTests: 'Unit tests covering headings, tables, fenced code, inline code with asterisks, XSS `<script>` escaping, and empty strings.',
    integrationTests: 'Run curriculum verification across all 11 study guides and downloadable handouts confirming zero raw markdown leaks.',
    tddRule: 'Commit a clean Git checkpoint first; preserve every existing assertion and add new regression tests before moving code.',
    staticGates: 'Run `npm run verify && npm run build` and verify zero TypeScript warnings or bundle regressions.',
  },
};

interface PromptOption {
  id: keyof PromptFlags;
  label: string;
  weight: number;
  missingRisk: string;
}

interface PromptFlags {
  context: boolean;
  criteria: boolean;
  constraints: boolean;
  planFirst: boolean;
  unitEdges: boolean;
  integrationNeg: boolean;
  tddAntiCheat: boolean;
  staticGates: boolean;
}

const PROMPT_OPTIONS: PromptOption[] = [
  { id: 'context', label: 'Exact Target Files & Existing Patterns', weight: 14, missingRisk: 'AI may invent a conflicting folder structure or duplicate helpers.' },
  { id: 'criteria', label: 'Concrete Acceptance Criteria ("Done")', weight: 14, missingRisk: 'AI guesses edge behavior and finishes before requirements are truly met.' },
  { id: 'constraints', label: 'Explicit Constraints & Non-Goals', weight: 12, missingRisk: 'AI may install unwanted packages or refactor unrelated files.' },
  { id: 'planFirst', label: 'Plan-First / Ask Clarifying Questions Mode', weight: 12, missingRisk: 'AI edits many files immediately before you catch design misunderstandings.' },
  { id: 'unitEdges', label: 'Test Regime: Unit + Boundary/Edge Cases', weight: 14, missingRisk: 'Only happy-path inputs get tested; nulls, zeros, and boundaries break in production.' },
  { id: 'integrationNeg', label: 'Test Regime: Real Integration & Error Paths', weight: 14, missingRisk: 'Vanity coverage! Over-mocked tests miss real DB, HTTP 400/404/409, and auth bugs.' },
  { id: 'tddAntiCheat', label: 'Red-Green TDD & Anti-Weakening Rule', weight: 10, missingRisk: 'AI may quietly alter assertions or mock away broken logic to report "tests pass."' },
  { id: 'staticGates', label: 'Static Verification Gates (tsc / lint / build)', weight: 10, missingRisk: 'Subtle type mismatches or broken production builds slip past unit tests.' },
];

export function AiCodingStudioLab() {
  const [tab, setTab] = useState<'builder' | 'diff' | 'spec'>('builder');
  const [scenarioId, setScenarioId] = useState<DevScenarioId>('api');
  const [flags, setFlags] = useState<PromptFlags>({
    context: true,
    criteria: true,
    constraints: true,
    planFirst: true,
    unitEdges: true,
    integrationNeg: false,
    tddAntiCheat: false,
    staticGates: true,
  });
  const [copied, setCopied] = useState(false);

  const [promptStyle, setPromptStyle] = useState<'vague' | 'spec'>('vague');
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);

  const scenario = DEV_SCENARIOS[scenarioId];

  const score = useMemo(
    () => PROMPT_OPTIONS.reduce((acc, opt) => acc + (flags[opt.id] ? opt.weight : 0), 0),
    [flags]
  );
  const missingRisks = useMemo(
    () => PROMPT_OPTIONS.filter((opt) => !flags[opt.id]),
    [flags]
  );

  const builtPrompt = useMemo(() => {
    const lines: string[] = [`Goal: ${scenario.goal}`];
    if (flags.context) lines.push(`\nContext & Scope:\n- ${scenario.files}`);
    if (flags.criteria) lines.push(`\nAcceptance Criteria:\n- ${scenario.criteria}`);
    if (flags.constraints) lines.push(`\nConstraints & Non-Goals:\n- ${scenario.constraints}`);
    if (flags.planFirst) {
      lines.push(`\nCollaboration Mode:\n- First list any clarifying questions or edge cases and propose a short step-by-step plan. Wait for my approval before editing files.`);
    }
    const testLines: string[] = [];
    if (flags.unitEdges) testLines.push(`- Unit & Boundary Tests: ${scenario.unitTests}`);
    if (flags.integrationNeg) testLines.push(`- Integration & Error Paths: ${scenario.integrationTests}`);
    if (flags.tddAntiCheat) testLines.push(`- Testing Discipline: ${scenario.tddRule}`);
    if (flags.staticGates) testLines.push(`- Verification Gates: ${scenario.staticGates}`);
    if (testLines.length > 0) {
      lines.push(`\nTesting Coverage & Verification Regime:\n${testLines.join('\n')}`);
    }
    return lines.join('\n');
  }, [scenario, flags]);

  const toggleFlag = (id: keyof PromptFlags) => {
    setFlags((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(builtPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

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
          <button type="button" className={`chip-btn ${tab === 'builder' ? 'active' : ''}`} onClick={() => setTab('builder')}>
            1. Dev Prompt &amp; Test-Regime Builder
          </button>
          <button type="button" className={`chip-btn ${tab === 'diff' ? 'active' : ''}`} onClick={() => setTab('diff')}>
            2. AI Code Diff Detective (3 Traps)
          </button>
          <button type="button" className={`chip-btn ${tab === 'spec' ? 'active' : ''}`} onClick={() => setTab('spec')}>
            3. Vibe vs. Spec-First
          </button>
        </div>
      </div>

      {tab === 'builder' && (
        <div className="lab-grid">
          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">Choose a Real Coding Task</span>
              <div className="chip-wrap">
                {(Object.keys(DEV_SCENARIOS) as DevScenarioId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`chip-btn ${scenarioId === id ? 'active' : ''}`}
                    onClick={() => setScenarioId(id)}
                  >
                    {DEV_SCENARIOS[id].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-block">
              <span className="control-label">Toggle Prompt &amp; Testing-Regime Ingredients</span>
              {PROMPT_OPTIONS.map((opt) => (
                <label key={opt.id} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={flags[opt.id]}
                    onChange={() => toggleFlag(opt.id)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="lab-stage">
            <div className="metrics-pair">
              <div className="metric-box">
                <span>Prompt &amp; Test-Regime Score</span>
                <strong className={score >= 88 ? 'text-good' : score >= 60 ? 'text-warn' : ''}>
                  {score} / 100
                </strong>
              </div>
              <div className="metric-box">
                <span>Open Risk Gaps</span>
                <strong className={missingRisks.length === 0 ? 'text-good' : 'text-warn'}>
                  {missingRisks.length === 0 ? 'None — Production Ready!' : `${missingRisks.length} gap(s)`}
                </strong>
              </div>
            </div>

            <pre className="code-snippet">{builtPrompt}</pre>

            <div className="btn-group">
              <button type="button" className="btn btn-primary btn-sm" onClick={copyPrompt}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied Prompt!' : 'Copy Ready-to-Use Prompt'}
              </button>
              {score < 100 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setFlags({
                      context: true,
                      criteria: true,
                      constraints: true,
                      planFirst: true,
                      unitEdges: true,
                      integrationNeg: true,
                      tddAntiCheat: true,
                      staticGates: true,
                    })
                  }
                >
                  Enable All Best Practices
                </button>
              )}
            </div>

            {missingRisks.length > 0 ? (
              <div className="callout warning compact">
                <strong><AlertTriangle size={14} className="inline-icon" /> What Can Go Wrong Without Missing Clauses:</strong>
                <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
                  {missingRisks.map((r) => (
                    <li key={r.id}><strong>{r.label}:</strong> {r.missingRisk}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="lab-insight">
                <ShieldCheck size={16} className="text-good" />
                <p>
                  <strong>100/100 Engineering Prompt!</strong> You gave the AI exact scope, constraints, a plan-first gate, and a layered testing regime that prevents vanity coverage!
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'diff' && (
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
      )}

      {tab === 'spec' && (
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
Testing Regime:
- Integration tests covering 200 update, 400 invalid PIN, 404 unknown ID, and zero pin_hash leakage.
- Run strict tsc and full test suite without weakening assertions.
Process:
1. Propose a short plan first and wait for approval.
2. Keep the diff small and verify with automated tests.`}
              </pre>
              <ul>
                <li>✅ Clean plan reviewed before a single file changes.</li>
                <li>✅ Matches repo conventions &amp; security invariants on the first pass.</li>
                <li>✅ Small reviewable diff verified by a real testing regime.</li>
              </ul>
            </div>
          )}

          <div className="lab-insight">
            <Sparkles size={16} />
            <p>
              Spend 60 seconds writing constraints, non-goals, and your testing regime—it turns AI from a messy code generator into a reliable engineering partner!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
