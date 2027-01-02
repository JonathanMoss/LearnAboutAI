export const HUMANITY_CARDS = [
  {
    domain: 'Medicine & Biology',
    title: 'Protein Folding & Faster Drug Discovery',
    aiTech: 'Geometric Deep Learning & Diffusion (Module 2 & 5)',
    impact:
      'Predicted 200M+ 3D protein shapes (AlphaFold), helping researchers design treatments for rare diseases and malaria vaccines far faster.',
  },
  {
    domain: 'Accessibility',
    title: 'Live Vision & Captioning Superpowers',
    aiTech: 'Multimodal Vision + Speech Models (Module 5 & 6)',
    impact:
      'Describes rooms, menus, and medicine labels aloud for blind users; delivers instant accurate captions for deaf & hard-of-hearing communities.',
  },
  {
    domain: 'Climate & Planet',
    title: 'Extreme Weather & Clean Energy Grids',
    aiTech: 'Graph Neural Nets & RL Balancing (Module 2 & 3)',
    impact:
      'Forecasts cyclones & heatwaves at a fraction of supercomputer energy, spots early wildfire smoke on cameras, and balances solar/battery grids.',
  },
  {
    domain: 'Education',
    title: 'Patient, Adaptive 1-on-1 Tutoring',
    aiTech: 'LLMs + Grounded Retrieval (Module 5 & 7)',
    impact:
      "Explains tricky math or science at any reading level using analogies tailored to each student's hobbies—without rushing or judging.",
  },
];

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'text/plain;charset=utf-8'
): void {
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

export function buildOpenScadCode(
  clipWidth: number,
  deskThickness: number,
  cableDia: number,
  labelText: string
): string {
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
}

export function buildHomeAssistantYaml(
  haTrigger: 'garage' | 'washer' | 'solar',
  haLocalVoice: boolean
): string {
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
}

export function buildFamilyGameSpec(
  gameGenre: 'platformer' | 'space' | 'puzzle',
  gameEngine: 'html5' | 'godot'
): string {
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
}
