import { AlertTriangle, Check, Copy, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AiCodingDiffTab } from './AiCodingDiffTab';
import {
  DEV_SCENARIOS,
  type DevScenarioId,
  PROMPT_OPTIONS,
  type PromptFlags,
  buildDevPrompt,
} from './aiCodingStudioData';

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
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const [promptStyle, setPromptStyle] = useState<'vague' | 'spec'>('vague');
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);

  const score = useMemo(
    () => PROMPT_OPTIONS.reduce((acc, opt) => acc + (flags[opt.id] ? opt.weight : 0), 0),
    [flags]
  );
  const missingRisks = useMemo(() => PROMPT_OPTIONS.filter((opt) => !flags[opt.id]), [flags]);
  const builtPrompt = useMemo(() => buildDevPrompt(scenarioId, flags), [scenarioId, flags]);

  const toggleFlag = (id: keyof PromptFlags) => {
    setFlags((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(builtPrompt);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleLine = (id: string) => {
    setFlaggedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button
            type="button"
            className={`chip-btn ${tab === 'builder' ? 'active' : ''}`}
            onClick={() => setTab('builder')}
          >
            1. Dev Prompt &amp; Test-Regime Builder
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'diff' ? 'active' : ''}`}
            onClick={() => setTab('diff')}
          >
            2. AI Code Diff Detective (3 Traps)
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'spec' ? 'active' : ''}`}
            onClick={() => setTab('spec')}
          >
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
                  {missingRisks.length === 0
                    ? 'None — Production Ready!'
                    : `${missingRisks.length} gap(s)`}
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
                <strong>
                  <AlertTriangle size={14} className="inline-icon" /> What Can Go Wrong Without
                  Missing Clauses:
                </strong>
                <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
                  {missingRisks.map((r) => (
                    <li key={r.id}>
                      <strong>{r.label}:</strong> {r.missingRisk}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="lab-insight">
                <ShieldCheck size={16} className="text-good" />
                <p>
                  <strong>100/100 Engineering Prompt!</strong> You gave the AI exact scope,
                  constraints, a plan-first gate, and a layered testing regime that prevents vanity
                  coverage!
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'diff' && <AiCodingDiffTab flaggedIds={flaggedIds} onToggleLine={toggleLine} />}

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
              <pre className="code-snippet">
                &quot;Add user profiles and make it save progress to a database.&quot;
              </pre>
              <ul>
                <li>
                  ❌ AI invents its own folder layout &amp; installs 4 random libraries you
                  didn&apos;t want.
                </li>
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
              Spend 60 seconds writing constraints, non-goals, and your testing regime—it turns AI
              from a messy code generator into a reliable engineering partner!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
