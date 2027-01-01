import { useState } from 'react';
import { Bot, CheckCircle2, ChevronRight, RotateCcw, ShieldAlert } from 'lucide-react';
import { RichInline } from '../RichText';

interface AgentStep {
  phase: 'PLAN' | 'ACT' | 'OBSERVE' | 'REFLECT' | 'APPROVAL' | 'DONE';
  title: string;
  detail: string;
  payload?: string;
}

interface AgentScenario {
  id: string;
  title: string;
  goal: string;
  steps: AgentStep[];
}

const SCENARIOS: AgentScenario[] = [
  {
    id: 'picnic',
    title: 'Family Saturday Outing (Weather Recovery)',
    goal: 'User: "Plan a fun Saturday afternoon outing for our family of 4 and reserve tickets if needed."',
    steps: [
      {
        phase: 'PLAN',
        title: 'Break Goal into Checkable Steps',
        detail: 'First check the family calendar for free hours, then inspect Saturday weather before picking an outdoor vs. indoor venue.',
      },
      {
        phase: 'ACT',
        title: 'Call Read-Only Tool: get_weather("Saturday")',
        detail: 'Agent invokes the weather API rather than guessing from training data.',
        payload: 'tool: get_weather({ day: "Saturday", location: "Home" })',
      },
      {
        phase: 'OBSERVE',
        title: 'Tool Returned Unexpected Result!',
        detail: 'Forecast shows 85% chance of heavy thunderstorms & wind gusts from 1 PM to 6 PM.',
        payload: '{ rain_chance: 0.85, alert: "Thunderstorm Advisory", temp_c: 14 }',
      },
      {
        phase: 'REFLECT',
        title: 'Adapt Plan Mid-Flight',
        detail: 'Outdoor botanical picnic would be miserable! Pivot to indoor Science Discovery Museum and verify opening hours & family pass pricing.',
      },
      {
        phase: 'ACT',
        title: 'Call Tool: check_venue("Science Museum")',
        detail: 'Confirmed open 10 AM–6 PM with interactive robotics exhibit; 4 tickets = $48.',
        payload: '{ open: true, exhibit: "Robotics Alive!", price_total: 48 }',
      },
      {
        phase: 'APPROVAL',
        title: 'Human-in-the-Loop Gate (Payment / Booking)',
        detail: 'Purchasing tickets spends real money! The agent pauses and asks the parent to approve before charging any card.',
      },
      {
        phase: 'DONE',
        title: 'Mission Complete Safely',
        detail: 'Approved! Agent confirms the reservation and adds the Science Museum outing + rainy-day reminder to the family calendar.',
      },
    ],
  },
  {
    id: 'bugfix',
    title: 'Coding Agent (Test-Driven Error Recovery)',
    goal: 'User: "Fix the family allowance calculator so 3-way splits never lose a penny."',
    steps: [
      {
        phase: 'PLAN',
        title: 'Reproduce Before Editing',
        detail: 'Locate `splitAllowance.ts`, run existing unit tests, and add a failing test for splitting $10.00 three ways.',
      },
      {
        phase: 'ACT',
        title: 'Run Tool: run_tests("splitAllowance.test.ts")',
        detail: 'Executes test suite in sandboxed terminal.',
        payload: 'FAIL: expected sum($10.00) got $9.99 (floating-point rounding dropped $0.01)',
      },
      {
        phase: 'OBSERVE',
        title: 'Root Cause Confirmed',
        detail: 'Observed exact failure: `Math.floor(1000 / 3) * 3 = 999` cents, discarding the remainder cent.',
      },
      {
        phase: 'REFLECT',
        title: 'Design Minimal Fix',
        detail: 'Compute in integer cents and distribute the remainder penny cleanly across the first `remainder` recipients.',
      },
      {
        phase: 'ACT',
        title: 'Patch File & Re-Run Test Suite',
        detail: 'Applies 6-line diff and runs full tests + TypeScript typecheck.',
        payload: 'PASS: 14/14 tests passed • tsc --noEmit: 0 errors',
      },
      {
        phase: 'APPROVAL',
        title: 'Human Code Review Before Merge',
        detail: 'Agent presents the concise git diff and test output for human review before committing.',
      },
      {
        phase: 'DONE',
        title: 'Verified Fix Ready!',
        detail: 'Clean, tested, human-reviewed fix shipped without breaking any other calculation.',
      },
    ],
  },
];

const AGENT_LANDSCAPE = [
  {
    name: 'ChatGPT / Gemini / Claude (Consumer & Research)',
    category: 'General & Deep Research',
    pros: 'Zero setup, frontier reasoning, Deep Research, web/workspace connectors, image/voice modes',
    cons: 'Cloud privacy limits on free/personal tiers; usage caps during heavy sessions',
    cost: 'Free tier • ~$20/mo Standard • ~$100–$200/mo Heavy Pro',
  },
  {
    name: 'Perplexity',
    category: 'Search & Citation Agent',
    pros: 'Fast live web synthesis with inline clickable source links for fact-checking',
    cons: 'Not designed for editing local files or running terminal commands',
    cost: 'Free tier • ~$20/mo Pro',
  },
  {
    name: 'Antigravity / Claude Code / OpenAI Codex',
    category: 'Autonomous Coding Agents',
    pros: 'Reads whole repos, edits multi-file diffs, runs tests/Docker, MCP & browser tools',
    cons: 'Long autonomous runs consume significant token quotas; requires code review & Git checkpoints',
    cost: 'Included in AI plans (~$20–$200/mo) or Pay-As-You-Go API',
  },
  {
    name: 'Cursor / GitHub Copilot',
    category: 'IDE Coding Copilots & Agents',
    pros: 'Tight inline editor autocomplete + agent mode right inside VS Code workflow',
    cons: 'Tied to IDE workflow; premium model requests can hit monthly allowances',
    cost: 'Free starter • ~$10–$40/mo Pro • Enterprise seats',
  },
  {
    name: 'Cline / Aider / OpenCode + Ollama',
    category: 'Open-Source & Local Coding Agents',
    pros: 'Bring-your-own API key or 100% local $0/token models; open source & private',
    cons: 'Requires setup; smaller local models struggle on complex multi-file debugging',
    cost: '$0/token local (your hardware + power) or raw API usage',
  },
  {
    name: 'Home Assistant Assist + n8n Workflows',
    category: 'Smart Home & Automation Agents',
    pros: 'Predictable deterministic triggers + private local voice/home control on your server',
    cons: 'Initial home-lab setup effort; keep hard safety bounds on physical devices',
    cost: 'Free open-source self-hosted (optional cloud API if desired)',
  },
];

export function AgentLoopLab() {
  const [scenarioId, setScenarioId] = useState('picnic');
  const [stepIdx, setStepIdx] = useState(0);
  const [approved, setApproved] = useState<boolean | null>(null);
  const [view, setView] = useState<'loop' | 'landscape' | 'cost'>('loop');

  // Interactive Agent Token-Cost Estimator state
  const [turns, setTurns] = useState(12);
  const [contextTokensK, setContextTokensK] = useState(15);
  const [tier, setTier] = useState<'local' | 'budget' | 'frontier'>('budget');
  const [promptCache, setPromptCache] = useState(true);

  const costCalc = (() => {
    // Each loop turn sends accumulated context (~average 65% of max context) + generates ~600 output tokens
    const totalInputM = (turns * contextTokensK * 0.65) / 1000;
    const totalOutputM = (turns * 0.6) / 1000;
    const rates =
      tier === 'local'
        ? { inPerM: 0, outPerM: 0, label: 'Local Home Lab (Ollama)' }
        : tier === 'budget'
        ? { inPerM: 0.35, outPerM: 1.5, label: 'Fast Cloud Model (Flash / Mini class)' }
        : { inPerM: 3.0, outPerM: 15.0, label: 'Frontier Reasoning Model (Pro / Opus class)' };
    const cacheMultiplier = promptCache ? 0.25 : 1.0;
    const estCost = totalInputM * rates.inPerM * cacheMultiplier + totalOutputM * rates.outPerM;
    return {
      totalInputK: Math.round(totalInputM * 1000),
      totalOutputK: Math.round(totalOutputM * 1000),
      estCost,
      label: rates.label,
    };
  })();

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const currentStep = scenario.steps[stepIdx];

  const selectScenario = (id: string) => {
    setScenarioId(id);
    setStepIdx(0);
    setApproved(null);
  };

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button
            type="button"
            className={`chip-btn ${view === 'loop' ? 'active' : ''}`}
            onClick={() => setView('loop')}
          >
            Interactive Agent Loop
          </button>
          <button
            type="button"
            className={`chip-btn ${view === 'landscape' ? 'active' : ''}`}
            onClick={() => setView('landscape')}
          >
            Available Agents (Pros, Cons &amp; Cost)
          </button>
          <button
            type="button"
            className={`chip-btn ${view === 'cost' ? 'active' : ''}`}
            onClick={() => setView('cost')}
          >
            Agent Token-Cost Estimator
          </button>
        </div>

        {view === 'loop' && (
          <div className="btn-group">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip-btn ${scenarioId === s.id ? 'active' : ''}`}
                onClick={() => selectScenario(s.id)}
              >
                {s.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {view === 'loop' ? (
        <div className="agent-loop-wrap">
          <div className="goal-banner">
            <Bot size={18} />
            <span>{scenario.goal}</span>
          </div>

          <div className="phase-stepper">
            {scenario.steps.map((st, idx) => (
              <button
                key={`${st.phase}-${idx}`}
                type="button"
                className={`phase-pill phase-${st.phase.toLowerCase()} ${
                  idx === stepIdx ? 'current' : idx < stepIdx ? 'done' : ''
                }`}
                onClick={() => {
                  if (idx <= stepIdx || st.phase !== 'DONE') {
                    setStepIdx(idx);
                    if (idx < scenario.steps.length - 1) setApproved(null);
                  }
                }}
              >
                {idx + 1}. {st.phase}
              </button>
            ))}
          </div>

          <div className={`step-detail-card phase-border-${currentStep.phase.toLowerCase()}`}>
            <span className={`phase-tag phase-${currentStep.phase.toLowerCase()}`}>{currentStep.phase}</span>
            <h4>{currentStep.title}</h4>
            <p><RichInline text={currentStep.detail} /></p>
            {currentStep.payload && <pre className="code-snippet">{currentStep.payload}</pre>}

            <div className="step-actions">
              {currentStep.phase === 'APPROVAL' ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setApproved(true);
                      setStepIdx(stepIdx + 1);
                    }}
                  >
                    <CheckCircle2 size={15} /> Approve Action &amp; Finish
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setApproved(false)}
                  >
                    <ShieldAlert size={15} /> Decline Action
                  </button>
                </>
              ) : stepIdx < scenario.steps.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setStepIdx(stepIdx + 1)}
                >
                  Next Loop Beat <ChevronRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setStepIdx(0);
                    setApproved(null);
                  }}
                >
                  <RotateCcw size={14} /> Replay Loop
                </button>
              )}
            </div>

            {approved === false && (
              <div className="callout warning compact">
                <strong>Safe Stop!</strong> Because you declined at the Human-in-the-Loop gate, the agent cancelled the external action and changed nothing.
              </div>
            )}
          </div>
        </div>
      ) : view === 'landscape' ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Available Agent / Platform</th>
                <th>Category</th>
                <th>Pros</th>
                <th>Cons</th>
                <th>Typical Cost Model</th>
              </tr>
            </thead>
            <tbody>
              {AGENT_LANDSCAPE.map((row) => (
                <tr key={row.name}>
                  <td><strong>{row.name}</strong></td>
                  <td>{row.category}</td>
                  <td>{row.pros}</td>
                  <td>{row.cons}</td>
                  <td><strong>{row.cost}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint-text" style={{ marginTop: '0.6rem' }}>
            *Pricing tiers change frequently across vendors; ranges above reflect typical consumer subscriptions (~$10–$20/mo), heavy pro plans (~$100–$200/mo), API token billing, and $0/token local self-hosting.
          </p>
        </div>
      ) : (
        <div className="lab-grid">
          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">Simulate a Multi-Step Agent Session</span>
              <div className="slider-header">
                <label htmlFor="cost-turns">Agent Loop Turns (Tool Calls)</label>
                <strong>{turns} turns</strong>
              </div>
              <input
                id="cost-turns"
                type="range"
                min={1}
                max={40}
                value={turns}
                onChange={(e) => setTurns(Number(e.target.value))}
              />

              <div className="slider-header">
                <label htmlFor="cost-ctx">Average Context Size (Prompt + Files)</label>
                <strong>{contextTokensK}K tokens (~{Math.round(contextTokensK * 750).toLocaleString()} words)</strong>
              </div>
              <input
                id="cost-ctx"
                type="range"
                min={2}
                max={80}
                step={2}
                value={contextTokensK}
                onChange={(e) => setContextTokensK(Number(e.target.value))}
              />

              <span className="control-label">Model Pricing Tier</span>
              <div className="chip-wrap">
                <button type="button" className={`chip-btn ${tier === 'local' ? 'active' : ''}`} onClick={() => setTier('local')}>
                  Local Ollama ($0/tok)
                </button>
                <button type="button" className={`chip-btn ${tier === 'budget' ? 'active' : ''}`} onClick={() => setTier('budget')}>
                  Fast Cloud (~$0.35/1M in)
                </button>
                <button type="button" className={`chip-btn ${tier === 'frontier' ? 'active' : ''}`} onClick={() => setTier('frontier')}>
                  Frontier Cloud (~$3/1M in)
                </button>
              </div>

              <label className="checkbox-row">
                <input type="checkbox" checked={promptCache} onChange={(e) => setPromptCache(e.target.checked)} />
                <span>Prompt Caching enabled (~75% discount on repeated input context)</span>
              </label>
            </div>
          </div>

          <div className="lab-stage">
            <div className="metrics-grid-3">
              <div className="metric-box">
                <span>Total Input Tokens</span>
                <strong>{costCalc.totalInputK.toLocaleString()}K</strong>
              </div>
              <div className="metric-box">
                <span>Total Output Tokens</span>
                <strong>{costCalc.totalOutputK.toLocaleString()}K</strong>
              </div>
              <div className="metric-box">
                <span>Est. Session API Cost</span>
                <strong className={costCalc.estCost === 0 ? 'text-good' : costCalc.estCost > 1.5 ? 'text-warn' : ''}>
                  ${costCalc.estCost.toFixed(3)}
                </strong>
              </div>
            </div>
            <div className="lab-insight">
              <Bot size={16} />
              <p>
                <strong>{costCalc.label}:</strong> Notice how toggling <strong>Prompt Caching</strong> or routing simple steps to a fast/local model slashes API costs dramatically during 20–40 turn agent loops!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
