import { useMemo, useState } from 'react';
import { Copy, Download, Gamepad2, Globe, Home, Box, Check, Sparkles } from 'lucide-react';

type ProjectTab = 'humanity' | 'home' | 'cad3d' | 'game';

const HUMANITY_CARDS = [
  {
    domain: 'Medicine & Biology',
    title: 'Protein Folding & Faster Drug Discovery',
    aiTech: 'Geometric Deep Learning & Diffusion (Module 2 & 5)',
    impact: 'Predicted 200M+ 3D protein shapes (AlphaFold), helping researchers design treatments for rare diseases and malaria vaccines far faster.',
  },
  {
    domain: 'Accessibility',
    title: 'Live Vision & Captioning Superpowers',
    aiTech: 'Multimodal Vision + Speech Models (Module 5 & 6)',
    impact: 'Describes rooms, menus, and medicine labels aloud for blind users; delivers instant accurate captions for deaf & hard-of-hearing communities.',
  },
  {
    domain: 'Climate & Planet',
    title: 'Extreme Weather & Clean Energy Grids',
    aiTech: 'Graph Neural Nets & RL Balancing (Module 2 & 3)',
    impact: 'Forecasts cyclones & heatwaves at a fraction of supercomputer energy, spots early wildfire smoke on cameras, and balances solar/battery grids.',
  },
  {
    domain: 'Education',
    title: 'Patient, Adaptive 1-on-1 Tutoring',
    aiTech: 'LLMs + Grounded Retrieval (Module 5 & 7)',
    impact: 'Explains tricky math or science at any reading level using analogies tailored to each student\'s hobbies—without rushing or judging.',
  },
];

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function RealWorldProjectsLab() {
  const [tab, setTab] = useState<ProjectTab>('cad3d');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  const scadCode = useMemo(() => {
    const safeLabel = labelText.replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 8) || 'AI';
    return `// Parametric Desk Cable Clip — Generated in LearnAboutAI
// Open in free OpenSCAD (openscad.org), press F6 to Render, Export as STL for 3D Printing!
$fn = 48;

clip_width      = ${clipWidth};   // mm
desk_thickness  = ${deskThickness};   // mm (measure your desk + 0.5mm clearance!)
cable_diameter  = ${cableDia};    // mm
wall            = 3.5;  // mm strength wall

difference() {
  union() {
    // C-clamp body gripping the desk edge
    cube([26, clip_width, desk_thickness + wall * 2]);
    // Top cable-holder ring
    translate([26, clip_width / 2, desk_thickness + wall * 2 - (cable_diameter / 2 + wall)])
      rotate([90, 0, 0])
        cylinder(h = clip_width, d = cable_diameter + wall * 2, center = true);
  }
  // Desk slot cutout
  translate([-1, -1, wall])
    cube([22, clip_width + 2, desk_thickness]);
  // Cable channel cutout
  translate([26, clip_width / 2, desk_thickness + wall * 2 - (cable_diameter / 2 + wall)])
    rotate([90, 0, 0])
      cylinder(h = clip_width + 2, d = cable_diameter, center = true);
  // Snap-in cable entry slit
  translate([26 + cable_diameter * 0.35, -1, desk_thickness + wall * 2 - (cable_diameter / 2 + wall) - cable_diameter * 0.32])
    cube([cable_diameter, clip_width + 2, cable_diameter * 0.64]);
  // Embossed top label
  translate([11, clip_width / 2, desk_thickness + wall * 2 - 0.8])
    linear_extrude(height = 1.2)
      text("${safeLabel}", size = 5, halign = "center", valign = "center", font = "Liberation Sans:style=Bold");
}
`;
  }, [clipWidth, deskThickness, cableDia, labelText]);

  const haYaml = useMemo(() => {
    if (haTrigger === 'garage') {
      return `alias: "Garage Open While Raining Alert"
description: "Deterministic Home Assistant safety alert — zero cloud needed"
mode: single
trigger:
  - platform: state
    entity_id: binary_sensor.garage_door_contact
    to: "on"
    for:
      minutes: 10
condition:
  - condition: state
    entity_id: weather.home
    state: "rainy"
action:
  - service: notify.family_phones
    data:
      title: "🌧️ Garage Door Left Open"
      message: "The garage has been open for 10 min and rain is detected!"${
        haLocalVoice
          ? `
  - service: tts.speak
    target:
      entity_id: tts.piper_local
    data:
      media_player_entity_id: media_player.kitchen_speaker
      message: "Heads up! The garage door is still open and it is raining outside."`
          : ''
      }`;
    }
    if (haTrigger === 'washer') {
      return `alias: "Washing Machine Finished Reminder"
description: "Smart plug power-drop automation built with local Home Assistant"
mode: single
trigger:
  - platform: numeric_state
    entity_id: sensor.washer_plug_power
    below: 4
    for:
      minutes: 3
condition:
  - condition: time
    after: "07:30:00"
    before: "21:30:00"
action:
  - service: notify.family_phones
    data:
      title: "🧺 Laundry Ready!"
      message: "The washing machine finished its cycle."${
        haLocalVoice
          ? `
  - service: tts.speak
    target:
      entity_id: tts.piper_local
    data:
      media_player_entity_id: media_player.living_room_speaker
      message: "The washing machine has finished."`
          : ''
      }`;
    }
    return `alias: "Solar Surplus Smart Appliance Saver"
description: "Turn on battery/EV/dehumidifier when rooftop solar exports free energy"
mode: single
trigger:
  - platform: numeric_state
    entity_id: sensor.solar_net_export_watts
    above: 1800
    for:
      minutes: 5
condition:
  - condition: state
    entity_id: switch.smart_dehumidifier
    state: "off"
action:
  - service: switch.turn_on
    target:
      entity_id: switch.smart_dehumidifier${
        haLocalVoice
          ? `
  - service: notify.family_phones
    data:
      title: "☀️ Free Solar Power Active"
      message: "Solar surplus detected — started dehumidifier automatically!"`
          : ''
      }`;
  }, [haTrigger, haLocalVoice]);

  const gameSpec = useMemo(() => {
    const engineLabel = gameEngine === 'godot' ? 'Godot 4 (GDScript)' : 'HTML5 Canvas + TypeScript';
    const genreDetails =
      gameGenre === 'space'
        ? {
            title: 'Asteroid Rescue Co-Op',
            loop: 'Pilot a tiny rescue pod with smooth thrust physics, dodge drifting asteroids, collect stranded satellites, and return to the mothership before fuel runs out.',
            slices: [
              'Slice 1: Player ship movement (thrust + rotation + screen wrap) & 60 FPS loop.',
              'Slice 2: Spawning drifting asteroids with circle hitbox collision + shield sparks.',
              'Slice 3: Collectible satellites, score counter, fuel meter, and restart button.',
              'Slice 4: Procedural starfield, synth sound effects, and high-score save!',
            ],
          }
        : gameGenre === 'platformer'
        ? {
            title: 'Clockwork Fox Jump',
            loop: 'Run, double-jump, and collect glowing gears across 3 hand-crafted levels while dodging patrolling wind-up beetles.',
            slices: [
              'Slice 1: Tilemap floor, gravity, coyote-time jump feel, and jump buffer.',
              'Slice 2: Collectible gears with particle pop & level exit portal.',
              'Slice 3: Simple patrol enemy AI + checkpoint respawn without frustration.',
              'Slice 4: Family level editor (JSON array) so kids can design new stages!',
            ],
          }
        : {
            title: 'Laser Mirror Lab',
            loop: 'Rotate mirrors and prisms on a 7x7 grid to bounce colored light beams into matching crystal targets.',
            slices: [
              'Slice 1: Grid state & ray-casting light path renderer.',
              'Slice 2: Click-to-rotate 45° mirrors and color-mixing prisms.',
              'Slice 3: Level validation (all targets lit = level cleared!) + 5 starter puzzles.',
              'Slice 4: Built-in solver check so AI-generated puzzles are mathematically verified solvable!',
            ],
          };

    return `# Family Game Spec: ${genreDetails.title} (${engineLabel})
Goal: ${genreDetails.loop}

AI-Assisted Build Plan (Small Verifiable Slices):
${genreDetails.slices.map((s) => `- ${s}`).join('\n')}

Prompting Guardrails (from Module 10):
- Build ONLY Slice 1 first so we can playtest the controls before adding enemies or menus.
- Keep art clean using geometric/SVG sprites first; replace with custom art once gameplay feels fun!
- Commit a Git checkpoint after every working slice.`;
  }, [gameGenre, gameEngine]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="lab-stack">
      <div className="lab-toolbar">
        <div className="btn-group">
          <button type="button" className={`chip-btn ${tab === 'cad3d' ? 'active' : ''}`} onClick={() => setTab('cad3d')}>
            <Box size={14} /> 3D Printing (OpenSCAD)
          </button>
          <button type="button" className={`chip-btn ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
            <Home size={14} /> Home Assistant YAML
          </button>
          <button type="button" className={`chip-btn ${tab === 'game' ? 'active' : ''}`} onClick={() => setTab('game')}>
            <Gamepad2 size={14} /> Family Game Blueprint
          </button>
          <button type="button" className={`chip-btn ${tab === 'humanity' ? 'active' : ''}`} onClick={() => setTab('humanity')}>
            <Globe size={14} /> AI for Humanity
          </button>
        </div>
      </div>

      {tab === 'cad3d' && (
        <div className="lab-grid">
          <div className="lab-stage">
            <div className="cad-preview-box">
              <span className="mini-caption">Live Parametric Cross-Section Preview (Exact Millimeters)</span>
              <svg viewBox="0 0 360 205" className="cad-svg" aria-label="Parametric 3D desk cable clip preview">
                {/* Desk representation */}
                <rect
                  x={22}
                  y={100 - deskThickness * 1.4}
                  width={150}
                  height={deskThickness * 2.8}
                  fill="#334155"
                  rx={3}
                />
                <text x={72} y={104} fill="#94a3b8" fontSize="11" fontWeight="700">
                  DESK ({deskThickness} mm)
                </text>

                {/* 3D-printed C-clamp profile */}
                <path
                  d={`M 95 ${100 - deskThickness * 1.4 - 12}
                      H 220
                      V ${100 + deskThickness * 1.4 + 12}
                      H 95
                      V ${100 + deskThickness * 1.4}
                      H 206
                      V ${100 - deskThickness * 1.4}
                      H 95 Z`}
                  fill="#0ea5e9"
                  fillOpacity="0.88"
                  stroke="#e0f2fe"
                  strokeWidth="2"
                />

                {/* Cable loop ring on right */}
                <circle
                  cx={228 + cableDia * 1.1}
                  cy={100 - deskThickness * 1.4 + 4}
                  r={cableDia * 1.45 + 7}
                  fill="#0ea5e9"
                  stroke="#e0f2fe"
                  strokeWidth="2"
                />
                <circle
                  cx={228 + cableDia * 1.1}
                  cy={100 - deskThickness * 1.4 + 4}
                  r={cableDia * 1.45}
                  fill="#0f172a"
                />
                {/* Snap entry gap */}
                <rect
                  x={228 + cableDia * 1.6}
                  y={100 - deskThickness * 1.4 + 4 - cableDia * 0.7}
                  width={26}
                  height={cableDia * 1.4}
                  fill="#0f172a"
                />

                {/* Embossed label badge */}
                <text x={156} y={100 - deskThickness * 1.4 - 18} textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800">
                  &quot;{labelText || 'AI'}&quot; • Width: {clipWidth} mm
                </text>
                <text x={228 + cableDia * 1.1} y={176} textAnchor="middle" fill="#cbd5e1" fontSize="11">
                  Cable Slot: Ø {cableDia} mm
                </text>
              </svg>
            </div>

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

              <label htmlFor="cad-label" className="control-label">Embossed Text (max 8 chars)</label>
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
                Notice why <strong>code-based 3D CAD</strong> beats raw image-to-3D for practical prints: you measure your real desk with a ruler, slide one number, and export an exact millimeter-accurate STL in free OpenSCAD!
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'home' && (
        <div className="lab-grid">
          <div className="lab-stage">
            <span className="control-label">Generated Home Assistant Automation YAML (Deterministic + Private)</span>
            <pre className="code-snippet">{haYaml}</pre>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => downloadTextFile(`ha-${haTrigger}-automation.yaml`, haYaml, 'text/yaml;charset=utf-8')}
              >
                <Download size={14} /> Download .yaml
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => copyText('ha', haYaml)}>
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
                Before pasting into Home Assistant, swap the example <code>entity_id</code> names with your real sensor IDs and verify with <strong>Developer Tools → Check Configuration</strong>!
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
                onClick={() => downloadTextFile(`family-game-spec-${gameGenre}.md`, gameSpec, 'text/markdown;charset=utf-8')}
              >
                <Download size={14} /> Download Game Spec (.md)
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => copyText('game', gameSpec)}>
                {copiedKey === 'game' ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === 'game' ? 'Copied!' : 'Copy Spec'}
              </button>
            </div>
          </div>

          <div className="lab-controls">
            <div className="control-block">
              <span className="control-label">Pick Your Family Game Genre</span>
              <div className="chip-wrap">
                <button type="button" className={`chip-btn ${gameGenre === 'space' ? 'active' : ''}`} onClick={() => setGameGenre('space')}>
                  🚀 Space Rescue
                </button>
                <button type="button" className={`chip-btn ${gameGenre === 'platformer' ? 'active' : ''}`} onClick={() => setGameGenre('platformer')}>
                  🦊 Platformer
                </button>
                <button type="button" className={`chip-btn ${gameGenre === 'puzzle' ? 'active' : ''}`} onClick={() => setGameGenre('puzzle')}>
                  💎 Laser Puzzle
                </button>
              </div>
            </div>

            <div className="control-block">
              <span className="control-label">Target Engine</span>
              <div className="btn-group">
                <button type="button" className={`chip-btn ${gameEngine === 'godot' ? 'active' : ''}`} onClick={() => setGameEngine('godot')}>
                  Godot 4 (Free Open Source)
                </button>
                <button type="button" className={`chip-btn ${gameEngine === 'html5' ? 'active' : ''}`} onClick={() => setGameEngine('html5')}>
                  HTML5 Canvas (Browser)
                </button>
              </div>
            </div>

            <div className="lab-insight">
              <Sparkles size={16} />
              <p>
                Building in 4 tiny playtestable slices lets an 11-year-old test and tweak jump speed, colors, and levels immediately instead of wrestling a broken 1,000-line AI dump!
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
