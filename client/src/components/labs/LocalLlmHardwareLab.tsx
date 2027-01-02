import { Cpu, Gauge, Play, RotateCcw, Server, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { usePageVisible } from '../../hooks/useAnimationControl';
import {
  CONTEXT_CHOICES,
  HARDWARE_PRESETS,
  MODEL_CHOICES,
  QUANT_CHOICES,
  calculateLocalLlmFit,
} from '../../utils/localLlmSizing';

const SAMPLE_TOKENS = [
  'Running ',
  'models ',
  'locally ',
  'on ',
  'your ',
  'home ',
  'lab ',
  'keeps ',
  'every ',
  'family ',
  'note, ',
  'budget, ',
  'and ',
  'experiment ',
  '100% ',
  'private ',
  'with ',
  'zero ',
  'per-token ',
  'cloud ',
  'fees—',
  'and ',
  'generation ',
  'speed ',
  'depends ',
  'directly ',
  'on ',
  'how ',
  'fast ',
  'your ',
  'memory ',
  'streams ',
  'weights ',
  'into ',
  'the ',
  'processor!',
];

export function LocalLlmHardwareLab() {
  const [hwId, setHwId] = useState('rtx4070');
  const [modelId, setModelId] = useState('14b');
  const [quantId, setQuantId] = useState('q4');
  const [contextK, setContextK] = useState(16);
  const isPageVisible = usePageVisible();
  const [streaming, setStreaming] = useState(false);
  const [shownTokens, setShownTokens] = useState(0);

  const hw = HARDWARE_PRESETS.find((h) => h.id === hwId) ?? HARDWARE_PRESETS[1];
  const model = MODEL_CHOICES.find((m) => m.id === modelId) ?? MODEL_CHOICES[2];
  const quant = QUANT_CHOICES.find((q) => q.id === quantId) ?? QUANT_CHOICES[3];

  const calc = useMemo(
    () => calculateLocalLlmFit(hw, model, quant, contextK),
    [hw, model, quant, contextK]
  );

  const resetStream = () => {
    setStreaming(false);
    setShownTokens(0);
  };

  useEffect(() => {
    if (!streaming || !isPageVisible || calc.tokPerSec <= 0) return;
    const msPerToken = Math.max(18, Math.round(1000 / calc.tokPerSec));
    const timer = window.setInterval(() => {
      setShownTokens((prev) => {
        if (prev >= SAMPLE_TOKENS.length) {
          setStreaming(false);
          return prev;
        }
        return prev + 1;
      });
    }, msPerToken);
    return () => window.clearInterval(timer);
  }, [streaming, isPageVisible, calc.tokPerSec]);

  const barCeiling = Math.max(calc.budgetGb, calc.totalGb, 8);

  return (
    <div className="lab-grid">
      <div className="lab-stage">
        <div className="control-block">
          <span className="control-label">1. Select Your Hardware Profile</span>
          <div className="hw-preset-grid">
            {HARDWARE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`mode-card ${hwId === preset.id ? 'active' : ''}`}
                onClick={() => {
                  setHwId(preset.id);
                  resetStream();
                }}
              >
                <strong>{preset.name}</strong>
                <span>{preset.subtitle}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Memory Breakdown Bar */}
        <div className={`memory-status-card status-${calc.status}`}>
          <div className="memory-status-header">
            <div className="memory-title">
              <Server size={16} />
              <strong>{calc.statusLabel}</strong>
            </div>
            <span className="memory-nums">
              {calc.totalGb.toFixed(1)} GB needed / {calc.budgetGb.toFixed(0)} GB{' '}
              {hw.fastMemoryGb > 0 ? (hw.unified ? 'Unified Pool' : 'GPU VRAM') : 'Usable RAM'}
            </span>
          </div>

          <div className="stacked-bar-wrap">
            <div className="stacked-bar">
              <div
                className="bar-seg seg-weights"
                style={{ width: `${(calc.weightsGb / barCeiling) * 100}%` }}
                title={`Model Weights: ${calc.weightsGb.toFixed(1)} GB`}
              />
              <div
                className="bar-seg seg-kv"
                style={{ width: `${(calc.kvCacheGb / barCeiling) * 100}%` }}
                title={`KV Cache (${contextK}K context): ${calc.kvCacheGb.toFixed(1)} GB`}
              />
              <div
                className="bar-seg seg-overhead"
                style={{ width: `${(calc.overheadGb / barCeiling) * 100}%` }}
                title={`Runtime Overhead: ${calc.overheadGb.toFixed(1)} GB`}
              />
            </div>
            <div
              className="budget-marker"
              style={{ left: `${Math.min(99, (calc.budgetGb / barCeiling) * 100)}%` }}
              title="Fast memory limit"
            >
              <span>Limit ({calc.budgetGb.toFixed(0)} GB)</span>
            </div>
          </div>

          <div className="lab-legend compact">
            <span>
              <i className="dot indigo" /> Weights: {calc.weightsGb.toFixed(1)} GB
            </span>
            <span>
              <i className="dot cyan" /> KV Cache ({contextK}K): {calc.kvCacheGb.toFixed(1)} GB
            </span>
            <span>
              <i className="dot slate" /> Overhead: {calc.overheadGb.toFixed(1)} GB
            </span>
          </div>
        </div>

        {/* Live Simulated Streaming Speed Preview */}
        <div className="stream-preview-card">
          <div className="stream-header">
            <span className="stream-title">
              <Gauge size={15} /> Live Token-Streaming Speed Preview
            </span>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={calc.status === 'oom'}
                onClick={() => {
                  setShownTokens(0);
                  setStreaming(true);
                }}
              >
                <Play size={14} /> Preview{' '}
                {calc.tokPerSec > 0 ? `${calc.tokPerSec.toFixed(1)} tok/s` : 'N/A'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setStreaming(false);
                  setShownTokens(0);
                }}
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
          <div className="stream-output">
            {calc.status === 'oom' ? (
              <span className="text-warn">
                ⚠️ Cannot load model — exceeds available memory. Drop quantization to Q4_K_M or pick
                a smaller model!
              </span>
            ) : shownTokens === 0 && !streaming ? (
              <span className="muted">
                Click &quot;Preview&quot; to feel how fast {calc.tokPerSec.toFixed(1)} tokens/sec
                actually reads in real time (human reading speed is ~6–8 tok/s).
              </span>
            ) : (
              <>
                {SAMPLE_TOKENS.slice(0, shownTokens).join('')}
                {streaming && <span className="cursor-blink">▌</span>}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="lab-controls">
        <div className="control-block">
          <span className="control-label">2. Model Parameter Size</span>
          <div className="chip-wrap">
            {MODEL_CHOICES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`chip-btn ${modelId === m.id ? 'active' : ''}`}
                onClick={() => {
                  setModelId(m.id);
                  resetStream();
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
          <span className="hint-text">Examples: {model.examples}</span>
        </div>

        <div className="control-block">
          <span className="control-label">3. Quantization Precision</span>
          <div className="chip-wrap">
            {QUANT_CHOICES.map((q) => (
              <button
                key={q.id}
                type="button"
                className={`chip-btn ${quantId === q.id ? 'active' : ''}`}
                onClick={() => {
                  setQuantId(q.id);
                  resetStream();
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
          <span className="hint-text">{quant.note}</span>
        </div>

        <div className="control-block">
          <span className="control-label">4. Context Window (KV Cache)</span>
          <div className="btn-group">
            {CONTEXT_CHOICES.map((ctx) => (
              <button
                key={ctx}
                type="button"
                className={`chip-btn ${contextK === ctx ? 'active' : ''}`}
                onClick={() => {
                  setContextK(ctx);
                  resetStream();
                }}
              >
                {ctx}K
              </button>
            ))}
          </div>
        </div>

        <div className="metrics-grid-3">
          <div className="metric-box">
            <span>Est. Speed</span>
            <strong
              className={calc.tokPerSec >= 20 ? 'text-good' : calc.tokPerSec > 0 ? 'text-warn' : ''}
            >
              {calc.tokPerSec > 0 ? `${calc.tokPerSec.toFixed(1)} tok/s` : 'OOM'}
            </strong>
          </div>
          <div className="metric-box">
            <span>Quality Kept</span>
            <strong>{quant.qualityPct}%</strong>
          </div>
          <div className="metric-box">
            <span>Est. Power</span>
            <strong>~{hw.powerWatts}W</strong>
          </div>
        </div>

        <div className="lab-insight">
          <Sparkles size={16} />
          <p>
            <Cpu size={14} className="inline-icon" /> Try switching <strong>14B</strong> from{' '}
            <strong>FP16</strong> to <strong>Q4_K_M</strong> on an RTX 4070 (12 GB), then bump
            Context from 16K to 128K to watch KV-Cache push it into slow CPU offload!
          </p>
        </div>
      </div>
    </div>
  );
}
