import { Box, Check, Copy, Download, Gamepad2, Globe, Home, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Cad3dPreviewSvg } from './Cad3dPreviewSvg';
import {
  HUMANITY_CARDS,
  buildFamilyGameSpec,
  buildHomeAssistantYaml,
  buildOpenScadCode,
  downloadTextFile,
} from './realWorldProjectTemplates';

type ProjectTab = 'humanity' | 'home' | 'cad3d' | 'game';

export function RealWorldProjectsLab() {
  const [tab, setTab] = useState<ProjectTab>('cad3d');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // 3D OpenSCAD parametric cable clip controls
  const [clipWidth, setClipWidth] = useState(24);
  const [deskThickness, setDeskThickness] = useState(20);
  const [cableDia, setCableDia] = useState(7);
  const [labelText, setLabelText] = useState('LAB');

  // Home Assistant automation builder
  const [haTrigger, setHaTrigger] = useState<'garage' | 'washer' | 'solar'>('garage');
  const [haLocalVoice, setHaLocalVoice] = useState(true);

  // Mini-game blueprint builder
  const [gameGenre, setGameGenre] = useState<'platformer' | 'space' | 'puzzle'>('space');
  const [gameEngine, setGameEngine] = useState<'html5' | 'godot'>('godot');

  const scadCode = useMemo(
    () => buildOpenScadCode(clipWidth, deskThickness, cableDia, labelText),
    [clipWidth, deskThickness, cableDia, labelText]
  );

  const haYaml = useMemo(
    () => buildHomeAssistantYaml(haTrigger, haLocalVoice),
    [haTrigger, haLocalVoice]
  );

  const gameSpec = useMemo(
    () => buildFamilyGameSpec(gameGenre, gameEngine),
    [gameGenre, gameEngine]
  );

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button
            type="button"
            className={`chip-btn ${tab === 'cad3d' ? 'active' : ''}`}
            onClick={() => setTab('cad3d')}
          >
            <Box size={14} /> 3D Printing (OpenSCAD)
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'home' ? 'active' : ''}`}
            onClick={() => setTab('home')}
          >
            <Home size={14} /> Home Assistant YAML
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'game' ? 'active' : ''}`}
            onClick={() => setTab('game')}
          >
            <Gamepad2 size={14} /> Family Game Blueprint
          </button>
          <button
            type="button"
            className={`chip-btn ${tab === 'humanity' ? 'active' : ''}`}
            onClick={() => setTab('humanity')}
          >
            <Globe size={14} /> AI for Humanity
          </button>
        </div>
      </div>

      {tab === 'cad3d' && (
        <div className="lab-grid">
          <div className="lab-stage">
            <Cad3dPreviewSvg
              clipWidth={clipWidth}
              deskThickness={deskThickness}
              cableDia={cableDia}
              labelText={labelText}
            />

            <pre className="code-snippet">{scadCode}</pre>
          </div>

          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">Customize Physical Dimensions</span>
              <div className="slider-header">
                <label htmlFor="cad-desk">Desk Thickness (mm)</label>
                <strong>{deskThickness} mm</strong>
              </div>
              <input
                id="cad-desk"
                type="range"
                min={12}
                max={34}
                value={deskThickness}
                onChange={(e) => setDeskThickness(Number(e.target.value))}
              />

              <div className="slider-header">
                <label htmlFor="cad-cable">Cable Diameter (mm)</label>
                <strong>{cableDia} mm</strong>
              </div>
              <input
                id="cad-cable"
                type="range"
                min={4}
                max={12}
                value={cableDia}
                onChange={(e) => setCableDia(Number(e.target.value))}
              />

              <div className="slider-header">
                <label htmlFor="cad-width">Clip Width (mm)</label>
                <strong>{clipWidth} mm</strong>
              </div>
              <input
                id="cad-width"
                type="range"
                min={16}
                max={36}
                value={clipWidth}
                onChange={(e) => setClipWidth(Number(e.target.value))}
              />

              <label htmlFor="cad-label" className="control-label">
                Embossed Text (max 8 chars)
              </label>
              <input
                id="cad-label"
                type="text"
                className="text-input"
                maxLength={8}
                value={labelText}
                onChange={(e) => setLabelText(e.target.value)}
              />
            </div>

            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => downloadTextFile(`cable-clip-${deskThickness}mm.scad`, scadCode)}
              >
                <Download size={14} /> Download Real .scad File
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => copyText('scad', scadCode)}
              >
                {copiedKey === 'scad' ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === 'scad' ? 'Copied!' : 'Copy OpenSCAD'}
              </button>
            </div>

            <div className="lab-insight">
              <Sparkles size={16} />
              <p>
                Notice why <strong>code-based 3D CAD</strong> beats raw image-to-3D for practical
                prints: you measure your real desk with a ruler, slide one number, and export an
                exact millimeter-accurate STL in free OpenSCAD!
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'home' && (
        <div className="lab-grid">
          <div className="lab-stage">
            <span className="control-label">
              Generated Home Assistant Automation YAML (Deterministic + Private)
            </span>
            <pre className="code-snippet">{haYaml}</pre>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  downloadTextFile(
                    `ha-${haTrigger}-automation.yaml`,
                    haYaml,
                    'text/yaml;charset=utf-8'
                  )
                }
              >
                <Download size={14} /> Download .yaml
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => copyText('ha', haYaml)}
              >
                {copiedKey === 'ha' ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === 'ha' ? 'Copied!' : 'Copy YAML'}
              </button>
            </div>
          </div>

          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">Choose a Practical Home Automation</span>
              <div className="radio-stack">
                <button
                  type="button"
                  className={`mode-card ${haTrigger === 'garage' ? 'active' : ''}`}
                  onClick={() => setHaTrigger('garage')}
                >
                  <strong>🌧️ Rainy Garage Door Alert</strong>
                  <span>Alerts family if the garage stays open 10 min during rain.</span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${haTrigger === 'washer' ? 'active' : ''}`}
                  onClick={() => setHaTrigger('washer')}
                >
                  <strong>🧺 Smart-Plug Laundry Finished</strong>
                  <span>Detects power dropping below 4W and notifies during daytime hours.</span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${haTrigger === 'solar' ? 'active' : ''}`}
                  onClick={() => setHaTrigger('solar')}
                >
                  <strong>☀️ Solar Surplus Energy Saver</strong>
                  <span>Automatically runs appliances when solar panels export spare power.</span>
                </button>
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={haLocalVoice}
                  onChange={(e) => setHaLocalVoice(e.target.checked)}
                />
                <span>Include 100% Local Piper TTS Voice Announcement</span>
              </label>
            </div>

            <div className="lab-insight">
              <Sparkles size={16} />
              <p>
                Before pasting into Home Assistant, swap the example <code>entity_id</code> names
                with your real sensor IDs and verify with{' '}
                <strong>Developer Tools → Check Configuration</strong>!
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'game' && (
        <div className="lab-grid">
          <div className="lab-stage">
            <span className="control-label">Spec-First Family Weekend Game Plan</span>
            <pre className="code-snippet">{gameSpec}</pre>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  downloadTextFile(
                    `family-game-spec-${gameGenre}.md`,
                    gameSpec,
                    'text/markdown;charset=utf-8'
                  )
                }
              >
                <Download size={14} /> Download Game Spec (.md)
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => copyText('game', gameSpec)}
              >
                {copiedKey === 'game' ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === 'game' ? 'Copied!' : 'Copy Spec'}
              </button>
            </div>
          </div>

          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">Pick Your Family Game Genre</span>
              <div className="chip-wrap">
                <button
                  type="button"
                  className={`chip-btn ${gameGenre === 'space' ? 'active' : ''}`}
                  onClick={() => setGameGenre('space')}
                >
                  🚀 Space Rescue
                </button>
                <button
                  type="button"
                  className={`chip-btn ${gameGenre === 'platformer' ? 'active' : ''}`}
                  onClick={() => setGameGenre('platformer')}
                >
                  🦊 Platformer
                </button>
                <button
                  type="button"
                  className={`chip-btn ${gameGenre === 'puzzle' ? 'active' : ''}`}
                  onClick={() => setGameGenre('puzzle')}
                >
                  💎 Laser Puzzle
                </button>
              </div>
            </div>

            <div className="control-block">
              <span className="control-label">Target Engine</span>
              <div className="btn-group">
                <button
                  type="button"
                  className={`chip-btn ${gameEngine === 'godot' ? 'active' : ''}`}
                  onClick={() => setGameEngine('godot')}
                >
                  Godot 4 (Free Open Source)
                </button>
                <button
                  type="button"
                  className={`chip-btn ${gameEngine === 'html5' ? 'active' : ''}`}
                  onClick={() => setGameEngine('html5')}
                >
                  HTML5 Canvas (Browser)
                </button>
              </div>
            </div>

            <div className="lab-insight">
              <Sparkles size={16} />
              <p>
                Building in 4 tiny playtestable slices lets an 11-year-old test and tweak jump
                speed, colors, and levels immediately instead of wrestling a broken 1,000-line AI
                dump!
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'humanity' && (
        <div className="humanity-grid">
          {HUMANITY_CARDS.map((card) => (
            <article key={card.title} className="humanity-card">
              <span className="eyebrow-pill">{card.domain}</span>
              <h4>{card.title}</h4>
              <p>{card.impact}</p>
              <div className="humanity-tech">
                <strong>Powered by:</strong> {card.aiTech}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
