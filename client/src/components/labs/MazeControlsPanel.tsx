import { Sparkles } from 'lucide-react';

interface MazeStats {
  episodes: number;
  wins: number;
  bestSteps: number | null;
  currentEpsilon: number;
  historySteps: number[];
}

interface MazeControlsPanelProps {
  stats: MazeStats;
  winRate: number;
  speed: number;
  alpha: number;
  gamma: number;
  autoDecay: boolean;
  showHeatmap: boolean;
  onSpeedChange: (val: number) => void;
  onEpsilonChange: (val: number) => void;
  onAlphaChange: (val: number) => void;
  onGammaChange: (val: number) => void;
  onAutoDecayChange: (val: boolean) => void;
  onShowHeatmapChange: (val: boolean) => void;
}

export function MazeControlsPanel({
  stats,
  winRate,
  speed,
  alpha,
  gamma,
  autoDecay,
  showHeatmap,
  onSpeedChange,
  onEpsilonChange,
  onAlphaChange,
  onGammaChange,
  onAutoDecayChange,
  onShowHeatmapChange,
}: MazeControlsPanelProps) {
  return (
    <div className="lab-controls">
      <div className="metrics-grid-3">
        <div className="metric-box">
          <span>Episodes</span>
          <strong>{stats.episodes}</strong>
        </div>
        <div className="metric-box">
          <span>Best Path</span>
          <strong className="text-good">
            {stats.bestSteps ? `${stats.bestSteps} steps` : '—'}
          </strong>
        </div>
        <div className="metric-box">
          <span>Cheese Rate</span>
          <strong>{winRate}%</strong>
        </div>
      </div>

      <div className="control-block">
        <div className="slider-header">
          <label htmlFor="maze-speed">Simulation Speed</label>
          <strong>{speed}x</strong>
        </div>
        <input
          id="maze-speed"
          type="range"
          min={1}
          max={40}
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
        />

        <div className="slider-header">
          <label htmlFor="maze-eps">Exploration (Epsilon ε)</label>
          <strong>{Math.round(stats.currentEpsilon * 100)}%</strong>
        </div>
        <input
          id="maze-eps"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={Number(stats.currentEpsilon.toFixed(2))}
          onChange={(e) => onEpsilonChange(Number(e.target.value))}
        />

        <div className="slider-header">
          <label htmlFor="maze-alpha">Learning Rate (α)</label>
          <strong>{alpha.toFixed(2)}</strong>
        </div>
        <input
          id="maze-alpha"
          type="range"
          min={0.05}
          max={0.8}
          step={0.05}
          value={alpha}
          onChange={(e) => onAlphaChange(Number(e.target.value))}
        />

        <div className="slider-header">
          <label htmlFor="maze-gamma">Future Focus (Discount γ)</label>
          <strong>{gamma.toFixed(2)}</strong>
        </div>
        <input
          id="maze-gamma"
          type="range"
          min={0.5}
          max={0.99}
          step={0.01}
          value={gamma}
          onChange={(e) => onGammaChange(Number(e.target.value))}
        />

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={autoDecay}
            onChange={(e) => onAutoDecayChange(e.target.checked)}
          />
          <span>Auto-decay Exploration as mouse learns</span>
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={showHeatmap}
            onChange={(e) => onShowHeatmapChange(e.target.checked)}
          />
          <span>Show Q-Value Heatmap &amp; Policy Arrows</span>
        </label>
      </div>

      <div className="chart-box">
        <span className="mini-caption">Steps per Episode (Drops as Mouse Learns Shortcut)</span>
        <svg viewBox="0 0 260 66" className="sparkline-svg">
          {stats.historySteps.length > 1 && (
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={stats.historySteps
                .map((stepsVal, idx) => {
                  const x = (idx / Math.max(1, stats.historySteps.length - 1)) * 252 + 4;
                  const y = 60 - (Math.min(180, stepsVal) / 180) * 52;
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ')}
            />
          )}
        </svg>
      </div>

      <div className="lab-insight">
        <Sparkles size={16} />
        <p>
          Hit <strong>+50 Episodes</strong> to watch green Q-values ripple backward from the cheese,
          then drop a wall right onto the mouse&apos;s best path to watch it adapt!
        </p>
      </div>
    </div>
  );
}
