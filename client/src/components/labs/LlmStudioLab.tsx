import { Sparkles, Wand2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ATTENTION_DEMOS,
  NEXT_TOKEN_PROMPTS,
  computeSoftmax,
  tokenizeDemo,
} from './llmStudioEngine';

export function LlmStudioLab({ rng = Math.random }: { rng?: () => number } = {}) {
  const [tab, setTab] = useState<'tokens' | 'attention' | 'temperature'>('tokens');
  const [inputText, setInputText] = useState(
    'Unbelievable! Artificial Intelligence transforms everyday creativity in 2026.'
  );
  const [attnId, setAttnId] = useState('big');
  const [promptIdx, setPromptIdx] = useState(0);
  const [temperature, setTemperature] = useState(0.7);
  const [sampledWord, setSampledWord] = useState<string | null>(null);

  const tokens = useMemo(() => tokenizeDemo(inputText), [inputText]);
  const activeAttn = ATTENTION_DEMOS.find((a) => a.id === attnId) ?? ATTENTION_DEMOS[0];
  const activePrompt = NEXT_TOKEN_PROMPTS[promptIdx];
  const probs = useMemo(
    () => computeSoftmax(activePrompt.candidates, temperature),
    [activePrompt, temperature]
  );

  const sampleNextToken = () => {
    if (temperature <= 0.08) {
      setSampledWord(probs[0].word);
      return;
    }
    const r = rng();
    let acc = 0;
    for (const p of probs) {
      acc += p.prob;
      if (r <= acc) {
        setSampledWord(p.word);
        return;
      }
    }
    setSampledWord(probs[probs.length - 1].word);
  };

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button
            type="button"
            className={`chip-btn ${tab === 'tokens' ? 'active' : ''}`}
            onClick={() => setTab('tokens')}
          >
            1. Tokenizer
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'attention' ? 'active' : ''}`}
            onClick={() => setTab('attention')}
          >
            2. Self-Attention Spotlight
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'temperature' ? 'active' : ''}`}
            onClick={() => setTab('temperature')}
          >
            3. Next-Token &amp; Temperature
          </button>
        </div>
      </div>

      {tab === 'tokens' && (
        <div className="llm-panel">
          <label htmlFor="llm-tok-input" className="control-label">
            Type any sentence to watch how an LLM chops it into numbered subword tokens:
          </label>
          <textarea
            id="llm-tok-input"
            rows={2}
            className="text-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />

          <div className="metrics-grid-3">
            <div className="metric-box">
              <span>Characters</span>
              <strong>{inputText.length}</strong>
            </div>
            <div className="metric-box">
              <span>Tokens</span>
              <strong className="text-good">{tokens.length}</strong>
            </div>
            <div className="metric-box">
              <span>Chars / Token</span>
              <strong>{tokens.length ? (inputText.length / tokens.length).toFixed(1) : '0'}</strong>
            </div>
          </div>

          <div className="token-cloud" aria-label="Tokenized output">
            {tokens.map((t, i) => (
              <span key={`${t.text}-${i}`} className={`token-chip tc-${i % 6}`}>
                <span className="token-text">{t.text}</span>
                <span className="token-id">#{t.id}</span>
              </span>
            ))}
          </div>
          <p className="hint-text">
            Notice how short common words stay whole, while long words like &quot;Unbelievable&quot;
            split into multiple subword pieces!
          </p>
        </div>
      )}

      {tab === 'attention' && (
        <div className="llm-panel">
          <div className="btn-group">
            {ATTENTION_DEMOS.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`chip-btn ${attnId === d.id ? 'active' : ''}`}
                onClick={() => setAttnId(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="attention-strip">
            {activeAttn.words.map((word, idx) => {
              const weight = activeAttn.weights[idx] ?? 0;
              const isFocus = idx === activeAttn.focusIndex;
              return (
                <div
                  key={`${word}-${idx}`}
                  className={`attn-word ${isFocus ? 'focus' : ''}`}
                  style={
                    isFocus
                      ? undefined
                      : {
                          backgroundColor: `rgba(6, 182, 212, ${0.08 + weight * 1.15})`,
                          borderColor: weight > 0.2 ? '#06b6d4' : undefined,
                        }
                  }
                >
                  <span className="attn-label">{word}</span>
                  <span className="attn-pct">
                    {isFocus ? 'QUERY' : `${Math.round(weight * 100)}%`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="lab-insight">
            <Sparkles size={16} />
            <p>{activeAttn.insight}</p>
          </div>
        </div>
      )}

      {tab === 'temperature' && (
        <div className="llm-panel">
          <div className="btn-group">
            {NEXT_TOKEN_PROMPTS.map((p, idx) => (
              <button
                key={p.prompt}
                type="button"
                className={`chip-btn ${promptIdx === idx ? 'active' : ''}`}
                onClick={() => {
                  setPromptIdx(idx);
                  setSampledWord(null);
                }}
              >
                Prompt #{idx + 1}
              </button>
            ))}
          </div>

          <div className="prompt-preview">
            <span>{activePrompt.prompt}</span>{' '}
            <strong className="sampled-pill">{sampledWord ?? '___'}</strong>
          </div>

          <div className="slider-header">
            <label htmlFor="llm-temp">Temperature Dial</label>
            <strong>
              {temperature.toFixed(2)} (
              {temperature < 0.3
                ? 'Precise / Coding'
                : temperature <= 1.0
                  ? 'Balanced / Natural'
                  : 'Wild / Chaotic'}
              )
            </strong>
          </div>
          <input
            id="llm-temp"
            type="range"
            min={0.05}
            max={2.0}
            step={0.05}
            value={temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
          />

          <div className="prob-bars">
            {probs.map((item) => (
              <div key={item.word} className="prob-row">
                <span className="prob-word">{item.word}</span>
                <div className="prob-track">
                  <div
                    className="prob-fill"
                    style={{ width: `${Math.max(2, item.prob * 100)}%` }}
                  />
                </div>
                <span className="prob-pct">{(item.prob * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>

          <button type="button" className="btn btn-primary btn-sm" onClick={sampleNextToken}>
            <Wand2 size={14} /> Sample Next Token
          </button>
        </div>
      )}
    </div>
  );
}
