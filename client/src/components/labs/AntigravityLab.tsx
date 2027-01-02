import { Cpu, Rocket, ShieldAlert, ShieldCheck, Terminal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RichInline } from '../RichText';
import { AntigravitySlashTab } from './AntigravitySlashTab';
import {
  type EffortId,
  ANTIGRAVITY_MODELS as MODELS,
  type ModelId,
  type PresetId,
  SLASH_COMMANDS,
  type SlashCmd,
  ANTIGRAVITY_TASKS as TASKS,
  TEST_ACTIONS,
  evaluateAntigravityAction,
} from './antigravityLabData';

type LabTab = 'models' | 'permissions' | 'slash';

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
  const effectiveEffort: EffortId =
    !activeModel.supportsExtra && effort === 'extra' ? 'high' : effort;

  const modelFeedback = useMemo(() => {
    if (activeTask.complexity === 'simple' && (modelId === 'neon' || effectiveEffort === 'extra')) {
      return {
        tone: 'warn' as const,
        text: 'Overkill for a quick CSS tweak! Switching to Gemini 4 Hydrogen (Low/Medium) finishes much faster while conserving your Neon/Pro quota.',
      };
    }
    if (activeTask.complexity === 'hard' && modelId === 'hydrogen' && effectiveEffort === 'low') {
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

  const evaluateAction = (act: (typeof TEST_ACTIONS)[number]) =>
    evaluateAntigravityAction(act, preset, {
      denyDestructive: ruleDenyDestructive,
      askCurl: ruleAskCurl,
      allowNpmTest: ruleAllowNpmTest,
    });

  const filteredCmds =
    cmdCat === 'All' ? SLASH_COMMANDS : SLASH_COMMANDS.filter((c) => c.cat === cmdCat);

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button
            type="button"
            className={`chip-btn ${tab === 'models' ? 'active' : ''}`}
            onClick={() => setTab('models')}
          >
            <Cpu size={14} /> 1. Model &amp; Thinking Level
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'permissions' ? 'active' : ''}`}
            onClick={() => setTab('permissions')}
          >
            <ShieldCheck size={14} /> 2. Permissions &amp; Sandbox Lab
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'slash' ? 'active' : ''}`}
            onClick={() => setTab('slash')}
          >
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
                      {lvl === 'extra'
                        ? 'Extra (xhigh)'
                        : lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                    </button>
                  );
                })}
              </div>
              {!activeModel.supportsExtra && (
                <span className="hint-text">
                  Note: <code className="inline-code">Extra (xhigh)</code> is available on Gemini
                  Neon, Helium, and Hydrogen.
                </span>
              )}
            </div>
          </div>

          <div className="lab-stage">
            <div className="metrics-pair">
              <div className="metric-box">
                <span>Response Speed</span>
                <strong>
                  {Math.max(
                    25,
                    activeModel.speed -
                      (effectiveEffort === 'extra' ? 28 : effectiveEffort === 'high' ? 14 : 0)
                  )}
                  %
                </strong>
              </div>
              <div className="metric-box">
                <span>Reasoning Depth</span>
                <strong className="text-good">
                  {Math.min(
                    100,
                    activeModel.depth +
                      (effectiveEffort === 'extra' ? 6 : effectiveEffort === 'low' ? -15 : 0)
                  )}
                  %
                </strong>
              </div>
            </div>

            <div className={`callout ${modelFeedback.tone === 'warn' ? 'warning' : 'tip'}`}>
              <strong>
                <Rocket size={14} className="inline-icon" /> Fit Check:
              </strong>{' '}
              <RichInline text={modelFeedback.text} />
            </div>

            <div className="control-block">
              <span className="control-label">Recommended Baseline Recipe for This Task</span>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>
                <RichInline text={activeTask.ideal} />
              </p>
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
                  <span>
                    Sandbox ON; auto-approves safe reversible actions, asks on risky/hidden paths.
                  </span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${preset === 'turbo' ? 'active' : ''}`}
                  onClick={() => setPreset('turbo')}
                >
                  <strong>Turbo (always-proceed)</strong>
                  <span>
                    Sandbox OFF — unrestricted terminal, filesystem &amp; web. Disposable setups
                    only!
                  </span>
                </button>
              </div>
            </div>

            <div className="control-block">
              <span className="control-label">
                2. Layer Custom Rules (Strict Precedence: Deny &gt; Ask &gt; Allow)
              </span>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={ruleDenyDestructive}
                  onChange={(e) => setRuleDenyDestructive(e.target.checked)}
                />
                <span>
                  <strong>DENY:</strong> Destructive home-dir wipe (
                  <code className="inline-code">rm -rf ~/</code>)
                </span>
              </label>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={ruleAskCurl}
                  onChange={(e) => setRuleAskCurl(e.target.checked)}
                />
                <span>
                  <strong>ASK:</strong> Outbound <code className="inline-code">curl</code> network
                  calls
                </span>
              </label>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={ruleAllowNpmTest}
                  onChange={(e) => setRuleAllowNpmTest(e.target.checked)}
                />
                <span>
                  <strong>ALLOW:</strong> Local <code className="inline-code">npm test</code> in
                  workspace
                </span>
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
                      <strong>
                        <RichInline text={act.label} />
                      </strong>
                      <span className={cls}>{res.decision}</span>
                    </div>
                    <p className="hint-text">
                      <RichInline text={res.reason} />
                    </p>
                  </div>
                );
              })}
            </div>
            {preset === 'turbo' && !ruleDenyDestructive && (
              <div className="callout warning compact">
                <ShieldAlert size={15} className="inline-icon" /> <strong>Danger Zone:</strong> With
                Turbo enabled and no Deny guardrails, even destructive commands run unchecked!
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'slash' && (
        <AntigravitySlashTab
          cmdCat={cmdCat}
          filteredCmds={filteredCmds}
          selectedCmd={selectedCmd}
          onSelectCategory={setCmdCat}
          onSelectCommand={setSelectedCmd}
        />
      )}
    </div>
  );
}
