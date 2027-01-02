export interface HardwarePreset {
  id: string;
  name: string;
  subtitle: string;
  fastMemoryGb: number;
  systemRamGb: number;
  unified: boolean;
  fastBandwidthGbs: number;
  ramBandwidthGbs: number;
  powerWatts: number;
}

export interface ModelChoice {
  id: string;
  label: string;
  totalParamsB: number;
  activeParamsB: number;
  examples: string;
  kvGbPer8k: number;
}

export interface QuantChoice {
  id: string;
  label: string;
  bytesPerParam: number;
  qualityPct: number;
  note: string;
}

export interface LocalLlmCalculation {
  weightsGb: number;
  kvCacheGb: number;
  overheadGb: number;
  totalGb: number;
  tokPerSec: number;
  status: 'gpu' | 'offload' | 'cpu' | 'oom';
  statusLabel: string;
  budgetGb: number;
}

export const HARDWARE_PRESETS: HardwarePreset[] = [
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

export const MODEL_CHOICES: ModelChoice[] = [
  {
    id: '3b',
    label: '3B (Tiny)',
    totalParamsB: 3,
    activeParamsB: 3,
    examples: 'Llama 3.2 3B, Qwen 2.5 3B, Gemma 3 4B',
    kvGbPer8k: 0.25,
  },
  {
    id: '8b',
    label: '8B (Sweet Spot)',
    totalParamsB: 8,
    activeParamsB: 8,
    examples: 'Llama 3.1 8B, Qwen 3 8B, Mistral 7B',
    kvGbPer8k: 0.55,
  },
  {
    id: '14b',
    label: '14B (Strong)',
    totalParamsB: 14,
    activeParamsB: 14,
    examples: 'Qwen 2.5 14B, Phi-4 14B, DeepSeek-R1 14B',
    kvGbPer8k: 0.85,
  },
  {
    id: '32b',
    label: '32B (Pro Local)',
    totalParamsB: 32,
    activeParamsB: 32,
    examples: 'Qwen 2.5 Coder 32B, Gemma 3 27B',
    kvGbPer8k: 1.4,
  },
  {
    id: 'moe',
    label: 'MoE 47B (13B Active)',
    totalParamsB: 47,
    activeParamsB: 13,
    examples: 'Mixtral 8x7B / Qwen MoE class',
    kvGbPer8k: 1.1,
  },
  {
    id: '70b',
    label: '70B (Heavyweight)',
    totalParamsB: 70,
    activeParamsB: 70,
    examples: 'Llama 3.3 70B, Qwen 72B',
    kvGbPer8k: 2.4,
  },
];

export const QUANT_CHOICES: QuantChoice[] = [
  {
    id: 'fp16',
    label: 'FP16 (16-bit)',
    bytesPerParam: 2.0,
    qualityPct: 100,
    note: 'Uncompressed original weights',
  },
  {
    id: 'q8',
    label: 'Q8_0 (8-bit)',
    bytesPerParam: 1.06,
    qualityPct: 99,
    note: 'Virtually lossless, half size',
  },
  {
    id: 'q6',
    label: 'Q6_K (6-bit)',
    bytesPerParam: 0.82,
    qualityPct: 98,
    note: 'High fidelity for coding/reasoning',
  },
  {
    id: 'q4',
    label: 'Q4_K_M (4-bit)',
    bytesPerParam: 0.62,
    qualityPct: 95,
    note: 'Most popular home-lab sweet spot',
  },
  {
    id: 'q3',
    label: 'Q3_K_M (3-bit)',
    bytesPerParam: 0.48,
    qualityPct: 86,
    note: 'Squeezes onto tight VRAM; slight quality dip',
  },
];

export const CONTEXT_CHOICES = [4, 16, 32, 64, 128];

export function calculateLocalLlmFit(
  hw: HardwarePreset,
  model: ModelChoice,
  quant: QuantChoice,
  contextK: number
): LocalLlmCalculation {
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
    statusLabel = hw.unified
      ? '100% Unified GPU Fit — Smooth & Quiet!'
      : '100% GPU VRAM Fit — Peak Speed!';
  } else if (hw.fastMemoryGb === 0 && totalGb <= hw.systemRamGb * 0.82) {
    status = 'cpu';
    tokPerSec = (hw.ramBandwidthGbs * 0.62) / Math.max(0.8, activeWeightsGb + kvCacheGb * 0.25);
    statusLabel = 'CPU + System RAM Only — Works, Noticeably Slower';
  } else if (!hw.unified && hw.fastMemoryGb > 0 && totalGb <= maxSystemPool) {
    status = 'offload';
    const gpuFraction = Math.max(
      0.1,
      (hw.fastMemoryGb - overheadGb) / Math.max(1, weightsGb + kvCacheGb)
    );
    const effectiveBw =
      1 / (gpuFraction / hw.fastBandwidthGbs + (1 - gpuFraction) / (hw.ramBandwidthGbs * 0.55));
    tokPerSec = (effectiveBw * 0.65) / Math.max(0.8, activeWeightsGb);
    statusLabel = `Partial CPU Offload (${Math.round(gpuFraction * 100)}% GPU / ${Math.round((1 - gpuFraction) * 100)}% RAM) — Speed Penalty!`;
  } else {
    status = 'oom';
    tokPerSec = 0;
    statusLabel =
      "Out of Memory (Won't Fit) — Try Q4 quantization, smaller model, or shorter context!";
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
}
