import { useMemo, useState } from 'react';
import { Cpu, Rocket, ShieldAlert, ShieldCheck, Sparkles, Terminal } from 'lucide-react';
import { RichInline } from '../RichText';

type LabTab = 'models' | 'permissions' | 'slash';
type ModelId = 'hydrogen' | 'carbon' | 'neon' | 'orchestrator';
type EffortId = 'low' | 'medium' | 'high' | 'extra';
type PresetId = 'request-review' | 'auto' | 'turbo';

const TASKS = [
  {
    id: 'typo',
    label: 'Fix a CSS typo & button padding',
    complexity: 'simple' as const,
    ideal: 'Hydrogen (Low or Medium) — instant turnaround with minimal quota use!',
  },
  {
    id: 'feature',
    label: 'Plan & build a 5-file feature with SQLite + tests',
    complexity: 'medium' as const,
    ideal: 'Neon/Carbon (High) for `/plan`, or Orchestrator to pair deep planning with fast execution!',
  },
  {
    id: 'race',
    label: 'Debug a subtle concurrency / race-condition bug',
    complexity: 'hard' as const,
    ideal: 'Gemini 4 Neon at High or Extra (`xhigh`) — maximum multi-step reasoning depth pays off here!',
  },
];

const MODELS: Record<ModelId, { name: string; speed: number; depth: number; supportsExtra: boolean; plan: string }> = {
  hydrogen: { name: 'Gemini 4 Hydrogen', speed: 95, depth: 62, supportsExtra: true, plan: 'All plans (Free / Plus / Pro / Enterprise)' },
  carbon: { name: 'Gemini 4 Carbon', speed: 78, depth: 84, supportsExtra: false, plan: 'Paid Pro / Ultra / Team / PAYG / Enterprise' },
  neon: { name: 'Gemini 4 Neon', speed: 65, depth: 98, supportsExtra: true, plan: 'Paid Pro / Ultra / Team / PAYG / Enterprise' },
  orchestrator: { name: 'Orchestrator (Planner + Executor)', speed: 82, depth: 94, supportsExtra: false, plan: 'Paid Pro / Ultra / Team / PAYG / Enterprise' },
};

interface TestAction {
  id: string;
  label: string;
  kind: 'sandbox-cmd' | 'network-cmd' | 'hidden-config' | 'mcp-write' | 'destructive';
  commandText: string;
}

const TEST_ACTIONS: TestAction[] = [
  { id: 'a1', label: 'Run `npm test` inside workspace', kind: 'sandbox-cmd', commandText: 'npm test' },
  { id: 'a2', label: 'Run `curl https://api.example.com` (needs network)', kind: 'network-cmd', commandText: 'curl https://api.example.com' },
  { id: 'a3', label: 'Edit `.git/config` or `mcp_config.json`', kind: 'hidden-config', commandText: 'write .git/config' },
  { id: 'a4', label: 'Call MCP write tool `create_event`', kind: 'mcp-write', commandText: 'mcp:calendar/create_event' },
  { id: 'a5', label: 'Run `rm -rf /tmp/build-cache` vs `rm -rf ~/`', kind: 'destructive', commandText: 'rm -rf ~/' },
];

interface SlashCmd {
  cmd: string;
  cat: 'Plan' | 'Delegate' | 'Session' | 'Customize' | 'CLI';
  surfaces: string;
  desc: string;
  example: string;
}

const SLASH_COMMANDS: SlashCmd[] = [
  { cmd: '/plan', cat: 'Plan', surfaces: 'App, CLI, IDEs', desc: 'Explores the repo and drafts a reviewable implementation plan before editing any files.', example: '/plan Add CSV export for family progress with unit tests' },
  { cmd: '/grill-me', cat: 'Plan', surfaces: 'App, CLI, IDEs', desc: 'Interviews you one question at a time with recommended answers before work starts.', example: '/plan /grill-me Design a local Ollama tutor sidebar' },
  { cmd: '/browser', cat: 'Delegate', surfaces: 'App, CLI, IDEs', desc: 'Delegates live web UI testing, clicking, and visual screenshots to a browser subagent.', example: '/browser Open http://localhost:3000 and verify Module 12 loads cleanly' },
  { cmd: '/goal', cat: 'Delegate', surfaces: 'App, CLI, IDEs', desc: 'Keeps working autonomously until the stated goal is fully verified complete.', example: '/goal Migrate all tests to strict assertions and confirm 100% pass' },
  { cmd: '/swarm', cat: 'Delegate', surfaces: 'App, CLI, Web', desc: 'Splits big work across named specialist agents and a verifier on a shared board.', example: '/swarm Audit frontend a11y, backend SQL safety, and Docker image size' },
  { cmd: '/schedule', cat: 'Delegate', surfaces: 'App, CLI, IDEs', desc: 'Sets a one-shot timer or recurring cron wake-up inside the current conversation.', example: '/schedule "0 9 * * 1" Summarize open GitHub issues for the week' },
  { cmd: '/btw', cat: 'Session', surfaces: 'App, CLI, IDEs', desc: 'Asks a quick read-only side question without interrupting the agent or polluting chat history.', example: '/btw Which file defines the SQLite profiles schema?' },
  { cmd: '/compact', cat: 'Session', surfaces: 'App, CLI', desc: 'Summarizes a long conversation into a crisp checkpoint to free context window space.', example: '/compact Keep the Docker findings; next we add integration tests' },
  { cmd: '/learn', cat: 'Customize', surfaces: 'App, CLI, IDEs', desc: 'Turns corrections from your session into persistent rules or skills after your approval.', example: '/learn Remember to always run npm run verify before docker build' },
  { cmd: '/plugin', cat: 'Customize', surfaces: 'App, CLI, IDEs', desc: 'Installs, enables, or creates bundled skills, rules, agents, and MCP plugins.', example: '/plugin' },
  { cmd: '/effort', cat: 'CLI', surfaces: 'CLI', desc: 'Adjusts model thinking level (`low`, `medium`, `high`, `xhigh`) on the fly in `agy`.', example: '/effort xhigh' },
  { cmd: '/permissions', cat: 'CLI', surfaces: 'CLI', desc: 'Opens the interactive permission rules manager for `~/.gemini/antigravity-cli/settings.json`.', example: '/permissions' },
  { cmd: '/usage', cat: 'CLI', surfaces: 'CLI, IDEs', desc: 'Displays your current model quota summary (in App: Settings → Usage).', example: '/usage' },
];

export function AntigravityLab() {
  const [tab, setTab] = useState<LabTab>('models');

  // Tab 1: Model & Effort Advisor
  const [taskId, setTaskId] = useState('feature');
  const [modelId, setModelId] = useState<ModelId>('neon');
  const [effort, setEffort] = useState<EffortId>('high');

  // Tab 2: Permission Policy Simulator
  const [preset, setPreset] = useState<PresetId>('request-review');
  const [ruleDenyDestructive, setRuleDenyDestructive] = useState(true);
  const [ruleAllowNpmTest, setRuleAllowNpmTest] = useState(true);
  const [ruleAskCurl, setRuleAskCurl] = useState(true);

  // Tab 3: Slash Commands Explorer
  const [cmdCat, setCmdCat] = useState<'All' | SlashCmd['cat']>('All');
  const [selectedCmd, setSelectedCmd] = useState<SlashCmd>(SLASH_COMMANDS[0]);

  const activeTask = TASKS.find((t) => t.id === taskId) ?? TASKS[1];
  const activeModel = MODELS[modelId];
  const effectiveEffort: EffortId = !activeModel.supportsExtra && effort === 'extra' ? 'high' : effort;

  const modelFeedback = useMemo(() => {
    if (activeTask.complexity === 'simple' && (modelId === 'neon' || effectiveEffort === 'extra')) {
      return {
        tone: 'warn' as const,
        text: 'Overkill for a quick CSS tweak! Switching to Gemini 4 Hydrogen (Low/Medium) finishes much faster while conserving your Neon/Pro quota.',
      };
    }
    if (activeTask.complexity === 'hard' && (modelId === 'hydrogen' && effectiveEffort === 'low')) {
      return {
        tone: 'warn' as const,
        text: 'Under-powered for a gnarly race condition! Bump up to Gemini 4 Neon at High or Extra (`xhigh`) for deeper multi-step reasoning.',
      };
    }
    return {
      tone: 'good' as const,
      text: `Great match! ${activeModel.name} (${effectiveEffort.toUpperCase()}) balances reasoning depth and speed nicely for this task.`,
    };
  }, [activeTask, modelId, effectiveEffort, activeModel.name]);

  const evaluateAction = (act: TestAction): { decision: 'DENY' | 'ASK' | 'ALLOW (SANDBOX)' | 'ALLOW'; reason: string } => {
    // 1. Strict precedence: DENY always wins—even in Turbo!
    if (act.kind === 'destructive' && ruleDenyDestructive) {
      return {
        decision: 'DENY',
        reason: 'Blocked by explicit Deny rule! Precedence is strictly Deny > Ask > Allow (even over Turbo).',
      };
    }
    // 2. Explicit ASK rule overrides Allow & presets
    if (act.kind === 'network-cmd' && ruleAskCurl) {
      return {
        decision: 'ASK',
        reason: 'Matched explicit Ask rule for outbound `curl` (Ask overrides Allow & Auto/Turbo).',
      };
    }
    // 3. Explicit ALLOW rule
    if (act.kind === 'sandbox-cmd' && ruleAllowNpmTest) {
      return {
        decision: 'ALLOW (SANDBOX)',
        reason: 'Matched explicit Allow rule (`npm test`) inside isolated Terminal Sandbox!',
      };
    }
    // 4. Fallback to chosen Permission Preset
    if (preset === 'turbo') {
      return {
        decision: 'ALLOW',
        reason: 'Turbo preset disables the Terminal Sandbox and auto-allows commands, files, and MCP/Web!',
      };
    }
    if (act.kind === 'sandbox-cmd') {
      return {
        decision: 'ALLOW (SANDBOX)',
        reason: 'Runs automatically inside the network-isolated Terminal Sandbox (workspace + temp dirs only).',
      };
    }
    if (act.kind === 'hidden-config') {
      return {
        decision: 'ASK',
        reason: 'Both Request Review and Auto ALWAYS prompt before modifying hidden/config paths (`.git`, `mcp_config.json`).',
      };
    }
    if (act.kind === 'mcp-write') {
      return {
        decision: 'ASK',
        reason: 'MCP & Web actions default to Ask in both Request Review and Auto unless explicitly allowlisted.',
      };
    }
    if (act.kind === 'network-cmd') {
      return {
        decision: 'ASK',
        reason: 'Sandbox blocks network access; escaping the sandbox for `curl` prompts you for approval.',
      };
    }
    return {
      decision: 'ASK',
      reason: 'High-risk/irreversible command outside workspace always requires explicit human review.',
    };
  };

  const filteredCmds =
    cmdCat === 'All' ? SLASH_COMMANDS : SLASH_COMMANDS.filter((c) => c.cat === cmdCat);

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button type="button" className={`chip-btn ${tab === 'models' ? 'active' : ''}`} onClick={() => setTab('models')}>
            <Cpu size={14} /> 1. Model &amp; Thinking Level
          </button>
          <button type="button" className={`chip-btn ${tab === 'permissions' ? 'active' : ''}`} onClick={() => setTab('permissions')}>
            <ShieldCheck size={14} /> 2. Permissions &amp; Sandbox Lab
          </button>
          <button type="button" className={`chip-btn ${tab === 'slash' ? 'active' : ''}`} onClick={() => setTab('slash')}>
            <Terminal size={14} /> 3. Slash Commands (<code className="inline-code">/</code>)
          </button>
        </div>
        <span className="muted-tag">Baseline: Google Antigravity v2.4.31</span>
      </div>

      {tab === 'models' && (
        <div className="lab-grid">
          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">1. Pick Your Current Coding Task</span>
              <div className="radio-stack">
                {TASKS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`mode-card ${taskId === t.id ? 'active' : ''}`}
                    onClick={() => setTaskId(t.id)}
                  >
                    <strong>{t.label}</strong>
                    <span>Complexity: {t.complexity.toUpperCase()}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-block">
              <span className="control-label">2. Select Antigravity Model</span>
              <div className="chip-wrap">
                {(Object.keys(MODELS) as ModelId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`chip-btn ${modelId === id ? 'active' : ''}`}
                    onClick={() => setModelId(id)}
                  >
                    {MODELS[id].name}
                  </button>
                ))}
              </div>
              <span className="hint-text">Plan availability: {activeModel.plan}</span>
            </div>

            <div className="control-block">
              <span className="control-label">3. Select Thinking / Effort Level</span>
              <div className="btn-group">
                {(['low', 'medium', 'high', 'extra'] as EffortId[]).map((lvl) => {
                  const disabled = lvl === 'extra' && !activeModel.supportsExtra;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={disabled}
                      className={`chip-btn ${effectiveEffort === lvl ? 'active' : ''}`}
                      onClick={() => setEffort(lvl)}
                    >
                      {lvl === 'extra' ? 'Extra (xhigh)' : lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                    </button>
                  );
                })}
              </div>
              {!activeModel.supportsExtra && (
                <span className="hint-text">
                  Note: <code className="inline-code">Extra (xhigh)</code> is available on Gemini Neon, Helium, and Hydrogen.
                </span>
              )}
            </div>
          </div>

          <div className="lab-stage">
            <div className="metrics-pair">
              <div className="metric-box">
                <span>Response Speed</span>
                <strong>
                  {Math.max(25, activeModel.speed - (effectiveEffort === 'extra' ? 28 : effectiveEffort === 'high' ? 14 : 0))}%
                </strong>
              </div>
              <div className="metric-box">
                <span>Reasoning Depth</span>
                <strong className="text-good">
                  {Math.min(100, activeModel.depth + (effectiveEffort === 'extra' ? 6 : effectiveEffort === 'low' ? -15 : 0))}%
                </strong>
              </div>
            </div>

            <div className={`callout ${modelFeedback.tone === 'warn' ? 'warning' : 'tip'}`}>
              <strong><Rocket size={14} className="inline-icon" /> Fit Check:</strong> <RichInline text={modelFeedback.text} />
            </div>

            <div className="control-block">
              <span className="control-label">Recommended Baseline Recipe for This Task</span>
              <p style={{ margin: 0, fontSize: '0.88rem' }}><RichInline text={activeTask.ideal} /></p>
              <pre className="code-snippet">
{`# Antigravity CLI equivalent:
agy --model ${modelId === 'orchestrator' ? 'orchestrator' : `gemini-4-${modelId}`} --effort ${effectiveEffort === 'extra' ? 'xhigh' : effectiveEffort}`}
              </pre>
            </div>
          </div>
        </div>
      )}

      {tab === 'permissions' && (
        <div className="lab-grid">
          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">1. Choose App Permission Preset</span>
              <div className="radio-stack">
                <button
                  type="button"
                  className={`mode-card ${preset === 'request-review' ? 'active' : ''}`}
                  onClick={() => setPreset('request-review')}
                >
                  <strong>Request Review (Default &amp; Safest)</strong>
                  <span>Terminal Sandbox ON (no network). Asks on host/network/MCP actions.</span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${preset === 'auto' ? 'active' : ''}`}
                  onClick={() => setPreset('auto')}
                >
                  <strong>Auto (Balanced)</strong>
                  <span>Sandbox ON; auto-approves safe reversible actions, asks on risky/hidden paths.</span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${preset === 'turbo' ? 'active' : ''}`}
                  onClick={() => setPreset('turbo')}
                >
                  <strong>Turbo (always-proceed)</strong>
                  <span>Sandbox OFF — unrestricted terminal, filesystem &amp; web. Disposable setups only!</span>
                </button>
              </div>
            </div>

            <div className="control-block">
              <span className="control-label">2. Layer Custom Rules (Strict Precedence: Deny &gt; Ask &gt; Allow)</span>
              <label className="checkbox-row">
                <input type="checkbox" checked={ruleDenyDestructive} onChange={(e) => setRuleDenyDestructive(e.target.checked)} />
                <span><strong>DENY:</strong> Destructive home-dir wipe (<code className="inline-code">rm -rf ~/</code>)</span>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={ruleAskCurl} onChange={(e) => setRuleAskCurl(e.target.checked)} />
                <span><strong>ASK:</strong> Outbound <code className="inline-code">curl</code> network calls</span>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={ruleAllowNpmTest} onChange={(e) => setRuleAllowNpmTest(e.target.checked)} />
                <span><strong>ALLOW:</strong> Local <code className="inline-code">npm test</code> in workspace</span>
              </label>
            </div>
          </div>

          <div className="lab-stage">
            <span className="control-label">Live Policy Evaluation (Test Every Agent Action)</span>
            <div className="mcp-server-list">
              {TEST_ACTIONS.map((act) => {
                const res = evaluateAction(act);
                const cls =
                  res.decision === 'DENY'
                    ? 'diff-tag warn'
                    : res.decision === 'ASK'
                    ? 'cap-pill write'
                    : 'cap-pill read';
                return (
                  <div key={act.id} className="mcp-server-card">
                    <div className="mcp-server-top">
                      <strong><RichInline text={act.label} /></strong>
                      <span className={cls}>{res.decision}</span>
                    </div>
                    <p className="hint-text"><RichInline text={res.reason} /></p>
                  </div>
                );
              })}
            </div>
            {preset === 'turbo' && !ruleDenyDestructive && (
              <div className="callout warning compact">
                <ShieldAlert size={15} className="inline-icon" /> <strong>Danger Zone:</strong> With Turbo enabled and no Deny guardrails, even destructive commands run unchecked!
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'slash' && (
        <div className="lab-stack">
          <div className="btn-group">
            {(['All', 'Plan', 'Delegate', 'Session', 'Customize', 'CLI'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip-btn ${cmdCat === cat ? 'active' : ''}`}
                onClick={() => setCmdCat(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="lab-grid">
            <div className="chip-wrap" style={{ alignContent: 'start' }}>
              {filteredCmds.map((c) => (
                <button
                  key={c.cmd}
                  type="button"
                  className={`mode-card ${selectedCmd.cmd === c.cmd ? 'active' : ''}`}
                  style={{ width: 'calc(50% - 0.3rem)', minWidth: '170px' }}
                  onClick={() => setSelectedCmd(c)}
                >
                  <strong><code>{c.cmd}</code></strong>
                  <span>{c.cat} • {c.surfaces}</span>
                </button>
              ))}
            </div>

            <div className="control-block">
              <span className="eyebrow-pill">{selectedCmd.cat} • {selectedCmd.surfaces}</span>
              <h3 style={{ margin: '0.35rem 0 0.25rem' }}><code>{selectedCmd.cmd}</code></h3>
              <p style={{ margin: '0 0 0.65rem', fontSize: '0.9rem' }}><RichInline text={selectedCmd.desc} /></p>
              <span className="control-label">Try Prompting:</span>
              <pre className="code-snippet">{selectedCmd.example}</pre>
              <div className="lab-insight">
                <Sparkles size={15} />
                <p>
                  Tip: Any custom or plugin skill (<code className="inline-code">SKILL.md</code>) also shows up automatically as <code className="inline-code">/&lt;skill-name&gt;</code> in your <code className="inline-code">/</code> menu!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
