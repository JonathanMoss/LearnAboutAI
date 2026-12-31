import { useEffect, useMemo, useState } from 'react';
import { Cpu, Gauge, Play, RotateCcw, Server, Sparkles } from 'lucide-react';

interface HardwarePreset {
  id: string;
  name: string;
  subtitle: string;
  fastMemoryGb: number;   // VRAM or Unified Memory
  systemRamGb: number;    // Fallback RAM if discrete GPU
  unified: boolean;
  fastBandwidthGbs: number;
  ramBandwidthGbs: number;
  powerWatts: number;
}

const HARDWARE_PRESETS: HardwarePreset[] = [
  {
    id: 'laptop',
    name: 'Everyday Laptop (CPU)',
    subtitle: '16 GB DDR5 RAM • No dedicated GPU',
    fastMemoryGb: 0,
    systemRamGb: 16,
    unified: false,
    fastBandwidthGbs: 0,
    ramBandwidthGbs: 55,
    powerWatts: 35,
  },
  {
    id: 'rtx4070',
    name: 'Gaming PC (RTX 4070)',
    subtitle: '12 GB VRAM + 32 GB System RAM',
    fastMemoryGb: 12,
    systemRamGb: 32,
    unified: false,
    fastBandwidthGbs: 504,
    ramBandwidthGbs: 60,
    powerWatts: 220,
  },
  {
    id: 'rtx3090',
    name: 'Home Lab GPU (RTX 3090/4090)',
    subtitle: '24 GB VRAM + 64 GB System RAM',
    fastMemoryGb: 24,
    systemRamGb: 64,
    unified: false,
    fastBandwidthGbs: 936,
    ramBandwidthGbs: 65,
    powerWatts: 330,
  },
  {
    id: 'mac48',
    name: 'Mac Mini / Studio (48 GB Unified)',
    subtitle: '48 GB Unified (~36 GB GPU pool) • Silent & low power',
    fastMemoryGb: 36,
    systemRamGb: 48,
    unified: true,
    fastBandwidthGbs: 273,
    ramBandwidthGbs: 273,
    powerWatts: 55,
  },
  {
    id: 'homelab_server',
    name: 'Home Lab Server (Dual 16 GB GPUs)',
    subtitle: '32 GB combined VRAM + 64 GB ECC RAM',
    fastMemoryGb: 32,
    systemRamGb: 64,
    unified: false,
    fastBandwidthGbs: 640,
    ramBandwidthGbs: 75,
    powerWatts: 290,
  },
];

interface ModelChoice {
  id: string;
  label: string;
  totalParamsB: number;
  activeParamsB: number; // differs for MoE!
  examples: string;
  kvGbPer8k: number; // approximate KV cache size per 8K context tokens (GQA modern models)
}

const MODEL_CHOICES: ModelChoice[] = [
  { id: '3b', label: '3B (Tiny)', totalParamsB: 3, activeParamsB: 3, examples: 'Llama 3.2 3B, Qwen 2.5 3B, Gemma 3 4B', kvGbPer8k: 0.25 },
  { id: '8b', label: '8B (Sweet Spot)', totalParamsB: 8, activeParamsB: 8, examples: 'Llama 3.1 8B, Qwen 3 8B, Mistral 7B', kvGbPer8k: 0.55 },
  { id: '14b', label: '14B (Strong)', totalParamsB: 14, activeParamsB: 14, examples: 'Qwen 2.5 14B, Phi-4 14B, DeepSeek-R1 14B', kvGbPer8k: 0.85 },
  { id: '32b', label: '32B (Pro Local)', totalParamsB: 32, activeParamsB: 32, examples: 'Qwen 2.5 Coder 32B, Gemma 3 27B', kvGbPer8k: 1.4 },
  { id: 'moe', label: 'MoE 47B (13B Active)', totalParamsB: 47, activeParamsB: 13, examples: 'Mixtral 8x7B / Qwen MoE class', kvGbPer8k: 1.1 },
  { id: '70b', label: '70B (Heavyweight)', totalParamsB: 70, activeParamsB: 70, examples: 'Llama 3.3 70B, Qwen 72B', kvGbPer8k: 2.4 },
];

interface QuantChoice {
  id: string;
  label: string;
  bytesPerParam: number;
  qualityPct: number;
  note: string;
}

const QUANT_CHOICES: QuantChoice[] = [
  { id: 'fp16', label: 'FP16 (16-bit)', bytesPerParam: 2.0, qualityPct: 100, note: 'Uncompressed original weights' },
  { id: 'q8', label: 'Q8_0 (8-bit)', bytesPerParam: 1.06, qualityPct: 99, note: 'Virtually lossless, half size' },
  { id: 'q6', label: 'Q6_K (6-bit)', bytesPerParam: 0.82, qualityPct: 98, note: 'High fidelity for coding/reasoning' },
  { id: 'q4', label: 'Q4_K_M (4-bit)', bytesPerParam: 0.62, qualityPct: 95, note: 'Most popular home-lab sweet spot' },
  { id: 'q3', label: 'Q3_K_M (3-bit)', bytesPerParam: 0.48, qualityPct: 86, note: 'Squeezes onto tight VRAM; slight quality dip' },
];

const CONTEXT_CHOICES = [4, 16, 32, 64, 128];

const SAMPLE_TOKENS = [
  'Running ', 'models ', 'locally ', 'on ', 'your ', 'home ', 'lab ', 'keeps ', 'every ', 'family ',
  'note, ', 'budget, ', 'and ', 'experiment ', '100% ', 'private ', 'with ', 'zero ', 'per-token ',
  'cloud ', 'fees—', 'and ', 'generation ', 'speed ', 'depends ', 'directly ', 'on ', 'how ', 'fast ',
  'your ', 'memory ', 'streams ', 'weights ', 'into ', 'the ', 'processor!',
];

export function LocalLlmHardwareLab() {
  const [hwId, setHwId] = useState('rtx4070');
  const [modelId, setModelId] = useState('14b');
  const [quantId, setQuantId] = useState('q4');
  const [contextK, setContextK] = useState(16);
  const [streaming, setStreaming] = useState(false);
  const [shownTokens, setShownTokens] = useState(0);

  const hw = HARDWARE_PRESETS.find((h) => h.id === hwId) ?? HARDWARE_PRESETS[1];
  const model = MODEL_CHOICES.find((m) => m.id === modelId) ?? MODEL_CHOICES[2];
  const quant = QUANT_CHOICES.find((q) => q.id === quantId) ?? QUANT_CHOICES[3];

  const calc = useMemo(() => {
    const weightsGb = model.totalParamsB * quant.bytesPerParam;
    const kvCacheGb = (contextK / 8) * model.kvGbPer8k;
    const overheadGb = 0.9;
    const totalGb = weightsGb + kvCacheGb + overheadGb;

    const activeWeightsGb = model.activeParamsB * quant.bytesPerParam;
    const maxSystemPool = hw.unified ? hw.fastMemoryGb : hw.fastMemoryGb + hw.systemRamGb * 0.82;

    let status: 'gpu' | 'offload' | 'cpu' | 'oom';
    let tokPerSec: number;
    let statusLabel: string;

    if (hw.fastMemoryGb > 0 && totalGb <= hw.fastMemoryGb) {
      status = 'gpu';
      tokPerSec = (hw.fastBandwidthGbs * 0.72) / Math.max(0.8, activeWeightsGb + kvCacheGb * 0.2);
      statusLabel = hw.unified ? '100% Unified GPU Fit — Smooth & Quiet!' : '100% GPU VRAM Fit — Peak Speed!';
    } else if (hw.fastMemoryGb === 0 && totalGb <= hw.systemRamGb * 0.82) {
      status = 'cpu';
      tokPerSec = (hw.ramBandwidthGbs * 0.62) / Math.max(0.8, activeWeightsGb + kvCacheGb * 0.25);
      statusLabel = 'CPU + System RAM Only — Works, Noticeably Slower';
    } else if (!hw.unified && hw.fastMemoryGb > 0 && totalGb <= maxSystemPool) {
      status = 'offload';
      const gpuFraction = Math.max(0.1, (hw.fastMemoryGb - overheadGb) / Math.max(1, weightsGb + kvCacheGb));
      const effectiveBw =
        1 / (gpuFraction / hw.fastBandwidthGbs + (1 - gpuFraction) / (hw.ramBandwidthGbs * 0.55));
      tokPerSec = (effectiveBw * 0.65) / Math.max(0.8, activeWeightsGb);
      statusLabel = `Partial CPU Offload (${Math.round(gpuFraction * 100)}% GPU / ${Math.round((1 - gpuFraction) * 100)}% RAM) — Speed Penalty!`;
    } else {
      status = 'oom';
      tokPerSec = 0;
      statusLabel = 'Out of Memory (Won\'t Fit) — Try Q4 quantization, smaller model, or shorter context!';
    }

    return {
      weightsGb,
      kvCacheGb,
      overheadGb,
      totalGb,
      tokPerSec: Math.min(220, tokPerSec),
      status,
      statusLabel,
      budgetGb: hw.fastMemoryGb > 0 ? hw.fastMemoryGb : hw.systemRamGb * 0.82,
    };
  }, [hw, model, quant, contextK]);

  // Reset streaming preview when hardware/model changes
  useEffect(() => {
    setStreaming(false);
    setShownTokens(0);
  }, [hwId, modelId, quantId, contextK]);

  useEffect(() => {
    if (!streaming || calc.tokPerSec <= 0) return;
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
  }, [streaming, calc.tokPerSec]);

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
                onClick={() => setHwId(preset.id)}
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
            <span><i className="dot indigo" /> Weights: {calc.weightsGb.toFixed(1)} GB</span>
            <span><i className="dot cyan" /> KV Cache ({contextK}K): {calc.kvCacheGb.toFixed(1)} GB</span>
            <span><i className="dot slate" /> Overhead: {calc.overheadGb.toFixed(1)} GB</span>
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
                <Play size={14} /> Preview {calc.tokPerSec > 0 ? `${calc.tokPerSec.toFixed(1)} tok/s` : 'N/A'}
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
                ⚠️ Cannot load model — exceeds available memory. Drop quantization to Q4_K_M or pick a smaller model!
              </span>
            ) : shownTokens === 0 && !streaming ? (
              <span className="muted">
                Click &quot;Preview&quot; to feel how fast {calc.tokPerSec.toFixed(1)} tokens/sec actually reads in real time (human reading speed is ~6–8 tok/s).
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
                onClick={() => setModelId(m.id)}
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
                onClick={() => setQuantId(q.id)}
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
                onClick={() => setContextK(ctx)}
              >
                {ctx}K
              </button>
            ))}
          </div>
        </div>

        <div className="metrics-grid-3">
          <div className="metric-box">
            <span>Est. Speed</span>
            <strong className={calc.tokPerSec >= 20 ? 'text-good' : calc.tokPerSec > 0 ? 'text-warn' : ''}>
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
            <Cpu size={14} className="inline-icon" /> Try switching <strong>14B</strong> from <strong>FP16</strong> to <strong>Q4_K_M</strong> on an RTX 4070 (12 GB), then bump Context from 16K to 128K to watch KV-Cache push it into slow CPU offload!
          </p>
        </div>
      </div>
    </div>
  );
}
