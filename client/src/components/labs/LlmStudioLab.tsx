import { useMemo, useState } from 'react';
import { Sparkles, Wand2 } from 'lucide-react';

// Simple educational BPE-like subword tokenizer for interactive demonstration
function tokenizeDemo(text: string): Array<{ text: string; id: number }> {
  if (!text) return [];
  const rawParts = text.match(/([A-Za-z]+|[0-9]+|[^\sA-Za-z0-9]|\s+)/g) ?? [];
  const tokens: Array<{ text: string; id: number }> = [];
  for (const part of rawParts) {
    if (/^[A-Za-z]{8,}$/.test(part)) {
      // Split long English words into plausible subword pieces
      const chunks = part.match(/.{1,4}/g) ?? [part];
      for (const ch of chunks) tokens.push({ text: ch, id: hashToken(ch) });
    } else if (/^\s+$/.test(part)) {
      if (tokens.length > 0) {
        // Attach single space prefix to next word like real BPE (simplified visually)
        tokens.push({ text: '␣', id: 220 });
      }
    } else {
      tokens.push({ text: part, id: hashToken(part) });
    }
  }
  return tokens;
}

function hashToken(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return Math.abs(h) % 49000 + 300;
}

interface AttentionDemo {
  id: string;
  label: string;
  words: string[];
  focusIndex: number;
  weights: number[]; // attention weights from focusIndex to every word
  insight: string;
}

const ATTENTION_DEMOS: AttentionDemo[] = [
  {
    id: 'big',
    label: 'Trophy ("too BIG")',
    words: ['The', 'trophy', "didn't", 'fit', 'in', 'the', 'suitcase', 'because', 'it', 'was', 'too', 'BIG.'],
    focusIndex: 8,
    weights: [0.02, 0.56, 0.04, 0.06, 0.02, 0.01, 0.08, 0.03, 0.04, 0.02, 0.03, 0.09],
    insight: 'Seeing "BIG", Self-Attention shines a bright 56% spotlight from "it" directly onto "trophy"!',
  },
  {
    id: 'small',
    label: 'Suitcase ("too SMALL")',
    words: ['The', 'trophy', "didn't", 'fit', 'in', 'the', 'suitcase', 'because', 'it', 'was', 'too', 'SMALL.'],
    focusIndex: 8,
    weights: [0.01, 0.09, 0.04, 0.05, 0.02, 0.02, 0.58, 0.03, 0.03, 0.02, 0.03, 0.08],
    insight: 'Changing just ONE word ("SMALL") flips Self-Attention—now "it" attends 58% to "suitcase"!',
  },
  {
    id: 'bank',
    label: 'Context ("river bank")',
    words: ['We', 'sat', 'on', 'the', 'muddy', 'river', 'bank', 'watching', 'boats', 'pass.'],
    focusIndex: 6,
    weights: [0.02, 0.05, 0.03, 0.02, 0.24, 0.44, 0.05, 0.04, 0.09, 0.02],
    insight: '"Bank" attends heavily to "river" (44%) and "muddy" (24%), disambiguating nature vs. finance!',
  },
];

interface NextTokenPrompt {
  prompt: string;
  candidates: Array<{ word: string; logit: number }>;
}

const NEXT_TOKEN_PROMPTS: NextTokenPrompt[] = [
  {
    prompt: 'The quick brown fox jumps over the',
    candidates: [
      { word: 'lazy', logit: 5.4 },
      { word: 'wooden', logit: 3.1 },
      { word: 'sleeping', logit: 2.7 },
      { word: 'garden', logit: 1.9 },
      { word: 'quantum', logit: 0.4 },
      { word: 'pineapple', logit: -0.4 },
    ],
  },
  {
    prompt: 'To bake chocolate chip cookies, preheat the',
    candidates: [
      { word: 'oven', logit: 6.0 },
      { word: 'air-fryer', logit: 2.4 },
      { word: 'kitchen', logit: 1.6 },
      { word: 'pan', logit: 1.3 },
      { word: 'spaceship', logit: -0.3 },
      { word: 'keyboard', logit: -0.8 },
    ],
  },
];

function computeSoftmax(candidates: Array<{ word: string; logit: number }>, temp: number) {
  const safeT = Math.max(0.05, temp);
  const scaled = candidates.map((c) => c.logit / safeT);
  const maxL = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - maxL));
  const sum = exps.reduce((a, b) => a + b, 0);
  return candidates.map((c, idx) => ({
    word: c.word,
    prob: exps[idx] / sum,
  }));
}

export function LlmStudioLab() {
  const [tab, setTab] = useState<'tokens' | 'attention' | 'temperature'>('tokens');
  const [inputText, setInputText] = useState('Unbelievable! Artificial Intelligence transforms everyday creativity in 2026.');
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
    const r = Math.random();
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
            Notice how short common words stay whole, while long words like &quot;Unbelievable&quot; split into multiple subword pieces!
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
                  <span className="attn-pct">{isFocus ? 'QUERY' : `${Math.round(weight * 100)}%`}</span>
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
              {temperature.toFixed(2)}{' '}
              ({temperature < 0.3 ? 'Precise / Coding' : temperature <= 1.0 ? 'Balanced / Natural' : 'Wild / Chaotic'})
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
                  <div className="prob-fill" style={{ width: `${Math.max(2, item.prob * 100)}%` }} />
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
