import { Bot, CheckCircle2, ChevronRight, RotateCcw, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { RichInline } from '../RichText';
import { AGENT_LANDSCAPE, AGENT_SCENARIOS, calculateAgentCost } from './agentLoopData';

export function AgentLoopLab() {
  const [scenarioId, setScenarioId] = useState('picnic');
  const [stepIdx, setStepIdx] = useState(0);
  const [approved, setApproved] = useState<boolean | null>(null);
  const [view, setView] = useState<'loop' | 'landscape' | 'cost'>('loop');

  const [turns, setTurns] = useState(12);
  const [contextTokensK, setContextTokensK] = useState(15);
  const [tier, setTier] = useState<'local' | 'budget' | 'frontier'>('budget');
  const [promptCache, setPromptCache] = useState(true);

  const costCalc = calculateAgentCost(turns, contextTokensK, tier, promptCache);
  const scenario = AGENT_SCENARIOS.find((s) => s.id === scenarioId) ?? AGENT_SCENARIOS[0];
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
            {AGENT_SCENARIOS.map((s) => (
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
            <span className={`phase-tag phase-${currentStep.phase.toLowerCase()}`}>
              {currentStep.phase}
            </span>
            <h4>{currentStep.title}</h4>
            <p>
              <RichInline text={currentStep.detail} />
            </p>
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
                <strong>Safe Stop!</strong> Because you declined at the Human-in-the-Loop gate, the
                agent cancelled the external action and changed nothing.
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
                  <td>
                    <strong>{row.name}</strong>
                  </td>
                  <td>{row.category}</td>
                  <td>{row.pros}</td>
                  <td>{row.cons}</td>
                  <td>
                    <strong>{row.cost}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint-text" style={{ marginTop: '0.6rem' }}>
            *Pricing tiers change frequently across vendors; ranges above reflect typical consumer
            subscriptions (~$10–$20/mo), heavy pro plans (~$100–$200/mo), API token billing, and
            $0/token local self-hosting.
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
                <strong>
                  {contextTokensK}K tokens (~{Math.round(contextTokensK * 750).toLocaleString()}{' '}
                  words)
                </strong>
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
                <button
                  type="button"
                  className={`chip-btn ${tier === 'local' ? 'active' : ''}`}
                  onClick={() => setTier('local')}
                >
                  Local Ollama ($0/tok)
                </button>
                <button
                  type="button"
                  className={`chip-btn ${tier === 'budget' ? 'active' : ''}`}
                  onClick={() => setTier('budget')}
                >
                  Fast Cloud (~$0.35/1M in)
                </button>
                <button
                  type="button"
                  className={`chip-btn ${tier === 'frontier' ? 'active' : ''}`}
                  onClick={() => setTier('frontier')}
                >
                  Frontier Cloud (~$3/1M in)
                </button>
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={promptCache}
                  onChange={(e) => setPromptCache(e.target.checked)}
                />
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
                <strong
                  className={
                    costCalc.estCost === 0 ? 'text-good' : costCalc.estCost > 1.5 ? 'text-warn' : ''
                  }
                >
                  ${costCalc.estCost.toFixed(3)}
                </strong>
              </div>
            </div>
            <div className="lab-insight">
              <Bot size={16} />
              <p>
                <strong>{costCalc.label}:</strong> Notice how toggling{' '}
                <strong>Prompt Caching</strong> or routing simple steps to a fast/local model
                slashes API costs dramatically during 20–40 turn agent loops!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
