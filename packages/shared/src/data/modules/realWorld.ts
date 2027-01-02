import type { ModuleDefinition } from '../../types/curriculum.js';

export const REAL_WORLD_MODULES: ModuleDefinition[] = [
  {
    id: 'm11',
    order: 11,
    shortTitle: 'Real-World AI',
    title: 'Real-World AI: Humanity, Smart Homes & Maker Projects',
    subtitle:
      'How AI improves healthcare, science & accessibility—and how your family can build 3D prints, indie games, and Home Assistant automations.',
    track: 'core',
    prerequisites: ['m6', 'm7'],
    estimatedMinutes: 14,
    lastReviewed: '2026-12-15',
    badgeName: 'Real-World Builder',
    badgeIcon: 'Globe',
    accent: '#0ea5e9',
    labType: 'real-world-projects',
    labTitle: 'Real-World AI Project Studio (3D CAD, Home Assistant, Games & Humanity)',
    labGoal:
      'Explore humanity breakthroughs, build a working Home Assistant YAML automation, generate & download a real 3D-printable OpenSCAD (.scad) file, and prototype a mini-game!',
    sections: [
      {
        id: 'm11-s1',
        title: 'AI for the Betterment of Mankind',
        tagline:
          'Where neural networks, vision, and reasoning save lives, unlock science, and empower people.',
        body: {
          explorer:
            'It is easy to think AI is only for chatbots or funny pictures—but some of the coolest AI in the world is helping doctors, scientists, and everyday people!\n\n• **Medicine & Biology:** AI systems like AlphaFold predicted the 3D shapes of over 200 million proteins in a fraction of the time it would take humans—helping scientists design new medicines faster.\n• **Accessibility Superpowers:** Live AI camera apps describe rooms and read medicine labels aloud for blind users, while real-time speech models caption conversations for deaf and hard-of-hearing people.\n• **Protecting Our Planet:** AI weather and satellite models spot wildfires earlier, forecast storms more accurately, and help solar/wind grids save huge amounts of clean energy.',
          standard:
            'Across science and public good, specialized AI models act as force multipliers for human experts:\n• **Healthcare & Structural Biology:** Deep learning (like AlphaFold) accelerated protein-structure prediction from years to minutes; computer-vision models assist radiologists in flagging subtle tumors and retinal disease early.\n• **Climate, Weather & Agriculture:** Neural weather forecasting models (such as GraphCast and GenCast) predict extreme weather trajectories rapidly at lower energy cost; precision-vision tractors target weeds with 90% less herbicide.\n• **Accessibility & Personalized Education:** Real-time speech-to-text, audio scene description, sign-language translation, and patient adaptive tutors open doors for learners of every ability.',
          pro: 'High-impact societal AI rarely relies on a bare chatbot—it pairs domain-specific inductive biases with rigorous human clinical/scientific validation:\n• **Geometric Deep Learning & Diffusion** (AlphaFold 3 / RFdiffusion) model molecular complexes and de novo protein binding.\n• **Graph Neural Networks & Probabilistic Diffusion** transform medium-range weather and power-grid load forecasting.\n• **Assistive Multimodal Models** compress latency to edge devices for real-time accessibility—requiring strict evaluation for demographic fairness, calibration, and clinician/human-in-the-loop oversight.',
        },
        keyTakeaway: {
          explorer:
            'Beyond chat, AI helps discover new medicines, predict extreme weather, protect farms, and give people with disabilities powerful everyday tools.',
          standard:
            'The highest-impact real-world AI pairs specialized models (vision, biology, forecasting, speech) with human experts in medicine, climate, and accessibility.',
          pro: 'Domain-specific deep learning (geometric, vision, multimodal, GNNs) paired with rigorous human validation delivers transformative scientific and humanitarian impact.',
        },
        realWorldExample:
          'Be My Eyes + multimodal vision AI lets blind and low-vision users point their phone camera at a thermostat, grocery shelf, or bus stop sign and get instant spoken guidance.',
      },
      {
        id: 'm11-s2',
        title: 'AI Around the Home & Home Assistant Automations',
        tagline:
          'Turning your home lab into a private, helpful smart home without sending household audio to the cloud.',
        body: {
          explorer:
            'With a home lab server and open-source **Home Assistant**, you can build a smart home that listens ONLY to your family and keeps your privacy inside your own walls!\n\nYou can ask an AI to help write clever automations—like dimming hallway lights gently at bedtime, announcing when the washing machine finishes, or warning you if the garage door was left open when it starts raining!',
          standard:
            'Home labs unlock remarkably practical, privacy-first everyday AI:\n• **Private Voice Assistant (Home Assistant Assist):** Combine local Whisper (speech-to-text) + Ollama (local LLM intent/chat) + Piper (text-to-speech) so voice commands run 100% on your LAN.\n• **YAML Automation Authoring & Debugging:** LLMs excel at translating plain English ("If solar surplus > 2 kW and EV charger is plugged in, start charging") into structured Home Assistant YAML—and explaining cryptic template errors.\n• **Local Vision & Smart Alerts:** Tools like Frigate run tiny fast object-detection models locally on camera feeds (package at front door, pet in garden) without monthly cloud subscriptions.',
          pro: 'For reliable smart-home AI, separate **deterministic automations** (YAML triggers/conditions for lights, alarms, HVAC safety limits) from **probabilistic LLM layers** (natural-language voice intent parsing, daily household digest summaries, or MCP tool calls to Home Assistant).\n\nAlways validate AI-generated YAML against your exact entity IDs (`sensor.*`, `light.*`), test edge cases (e.g., unavailable sensors or reboot states), and never let an unguarded LLM directly control life-safety hardware like locks, ovens, or heaters.',
        },
        keyTakeaway: {
          explorer:
            'Local AI + Home Assistant lets your family build private voice helpers, smart energy savers, and helpful house reminders.',
          standard:
            'Use AI to draft and debug Home Assistant YAML and power private local voice/vision—while keeping deterministic rules and safety limits on physical devices.',
          pro: 'Combine deterministic Home Assistant state machines with local Whisper/Ollama/Piper pipelines and strict entity-level guardrails.',
        },
        realWorldExample:
          'A single local 8B Ollama model connected to Home Assistant can answer "Did we leave any downstairs windows open?" by reading real sensor states via tool calling!',
        callout: {
          label: 'Home Safety Rule',
          text: 'Never give an autonomous AI unguarded control over doors/locks, gas/heating appliances, or alarms—keep hard physical/deterministic safety bounds!',
          tone: 'warning',
        },
      },
      {
        id: 'm11-s3',
        title: 'Maker Projects: 3D Printing (CAD), Games & Creative Builds',
        tagline:
          'How a family can design real physical parts and playable games in a single weekend.',
        body: {
          explorer:
            "Want to 3D-print a custom headphone hook, a personalized backpack tag, or a Lego-compatible robot mount? You don't need years of CAD school to start! AI can write **OpenSCAD** code—a simple text recipe that turns math into a real 3D model you can slice and print!\n\nLove video games? An 11-year-old and a parent can team up with AI to build a playable game in Godot, Scratch, or HTML5 Canvas—brainstorming story worlds, coding player physics, generating pixel art concepts, and debugging together!",
          standard:
            'AI dramatically lowers the barrier to hands-on creative & maker hobbies:\n• **3D Modeling & Printing:** Describe exact millimeter measurements to an LLM and ask for parametric **OpenSCAD** or **Blender Python** scripts. Because the model is code, you can tweak one variable (`cable_diameter = 6`) and re-export an STL in seconds!\n• **Indie & Family Game Creation:** Use AI as a co-designer and coding partner for Godot (GDScript), Unity (C#), or web Canvas games—iterating rapidly on mechanics, level generators, shader effects, dialogue trees, and playtest bug fixes.\n• **Electronics & Robotics:** Generate wiring checklists, ESP32/Arduino sketches, and sensor calibration code for weather stations or rover bots.',
          pro: 'Code-first parametric CAD (OpenSCAD / CadQuery / Build123d) is a natural sweet spot for LLMs because geometry is expressed as exact, inspectable, version-controllable code—unlike messy mesh-only text-to-3D generators that often produce non-manifold geometry with wrong physical tolerances.\n\nIn game dev, treat AI as an accelerator for scaffolding, shader math, procedural content, and boilerplate while keeping game feel, architecture, and asset cohesion firmly human-directed.',
        },
        keyTakeaway: {
          explorer:
            'AI can write 3D-printable OpenSCAD designs, help build real video games, and guide electronics projects—making family weekend builds way more fun!',
          standard:
            'Code-based 3D modeling (OpenSCAD/CadQuery) and AI-assisted game development turn plain-English specs into editable, printable, playable creations.',
          pro: 'Prefer parametric code-CAD (OpenSCAD/CadQuery) over raw mesh generation for functional tolerances, and pair AI game scaffolding with iterative human playtesting.',
        },
        realWorldExample:
          'Try the Project Studio below: tweak the dimensions of a 3D-printable Cable Clip or Family Nameplate and download a real `.scad` file ready for OpenSCAD!',
      },
      {
        id: 'm11-s4',
        title: 'From Idea to Reality: Verification in the Physical World',
        tagline: "Measure twice, simulate first, and keep humans in the creative driver's seat.",
        body: {
          explorer:
            'When an AI makes a mistake in a story, you just chuckle and rewrite a sentence. When an AI makes a mistake on a 3D print or a circuit, you might waste plastic or burn out an LED!\n\nAlways follow the **Maker Check**:\n1. Measure real objects with a ruler/calipers before printing.\n2. Preview your 3D model or test your game/automation in small steps.\n3. Double-check any electrical wiring or real-world safety rules with a trusted guide or adult.',
          standard:
            'Bridging digital AI into physical and creative projects brings everything in this course together:\n• **Measure & Validate:** Check physical tolerances (usually +0.3–0.5 mm clearance for 3D-printed snap fits), preview slices before printing, and verify voltages/pinouts on real datasheets—LLMs frequently hallucinate microcontroller pin numbers!\n• **Own the Craft:** Use AI to remove frustrating setup friction, then customize, playtest, and learn *why* the code or geometry works.\n• **Respect Licenses & Creators:** When publishing games, 3D models, or art publicly, respect open-source licenses and creator copyrights.',
          pro: 'Physical-world verification requires deterministic checks outside the LLM: CAD slicer manifold checks & caliper tolerance tests, pinout cross-checks against manufacturer PDFs (never trust memorized GPIO tables), Home Assistant config validation (`ha core check`), and unit/playtest loops for game physics.',
        },
        keyTakeaway: {
          explorer:
            'Always measure twice, preview before printing, and verify electronics or safety steps—AI is your helper, YOU are the maker!',
          standard:
            'Verify AI outputs against physical reality—check 3D tolerances in a slicer, verify hardware pinouts against real datasheets, and test automations safely.',
          pro: 'Ground physical maker workflows with deterministic validators: slicer geometry checks, manufacturer datasheets, config linters, and staged testing.',
        },
        realWorldExample:
          'Checking an ESP32 pinout datasheet takes 20 seconds and prevents a hallucinated "connect 5V to GPIO" suggestion from frying your sensor board!',
      },
    ],
    quiz: [
      {
        id: 'm11-q1',
        sectionId: 'm11-s1',
        prompt:
          'How did AI systems like AlphaFold make a major contribution to the betterment of mankind?',
        options: [
          'By mining cryptocurrency faster',
          'By replacing all doctors with chatbots',
          'By rapidly predicting 3D protein structures to accelerate biology research and medicine discovery',
          'By eliminating the need for laboratory testing',
        ],
        correctIndex: 2,
        explanation:
          'AlphaFold predicted hundreds of millions of 3D protein structures, saving scientists years of work in biology and medicine.',
        retryVariant: {
          prompt: 'Which real-world area shows AI empowering people with disabilities right today?',
          options: [
            'Turning off screen readers',
            'Removing captions from videos',
            'Making fonts invisible',
            'Multimodal camera apps describing surroundings for blind users and real-time speech captioning for deaf/hard-of-hearing users',
          ],
          correctIndex: 3,
          explanation:
            'Real-time vision description and speech-to-text accessibility models provide practical daily independence.',
        },
      },
      {
        id: 'm11-q2',
        sectionId: 'm11-s2',
        prompt:
          'How can a family run a private voice assistant with Home Assistant without sending household audio to external cloud servers?',
        options: [
          'By combining local components like Whisper (speech-to-text), Ollama (local LLM), and Piper (text-to-speech) on a home lab server',
          'By removing Wi-Fi from the entire neighborhood',
          'It is impossible to run speech or LLMs locally',
          'By posting voice clips to social media',
        ],
        correctIndex: 0,
        explanation:
          'Home Assistant Assist integrates local Whisper + Ollama + Piper so voice pipelines stay 100% on your local network.',
        retryVariant: {
          prompt: 'What is a key safety rule when combining AI with smart-home automations?',
          options: [
            'Give an autonomous LLM unrestricted access to unlock front doors and control ovens',
            'Keep deterministic YAML rules and hard safety limits on physical devices, avoiding unguarded AI control of life-safety hardware',
            'Never test entity IDs before deploying',
            'Disable all manual light switches',
          ],
          correctIndex: 1,
          explanation:
            'Deterministic automations and human/physical safety boundaries prevent probabilistic AI mistakes on critical home systems.',
        },
      },
      {
        id: 'm11-q3',
        sectionId: 'm11-s3',
        prompt:
          'Why is asking an AI to write parametric code-based CAD (like OpenSCAD or CadQuery) often better for functional 3D prints than raw mesh generators?',
        options: [
          'Because OpenSCAD requires zero measurements',
          'Because raw meshes cannot be viewed on a computer',
          'Because parametric code uses exact millimeter dimensions you can inspect, tweak with one variable, and print cleanly with proper tolerances',
          'Because 3D printers only accept JavaScript files',
        ],
        correctIndex: 2,
        explanation:
          'Parametric code-CAD produces clean, exact, editable geometry—ideal for brackets, mounts, and enclosures that need precise fit.',
        retryVariant: {
          prompt: 'How can families best use AI during a weekend game-creation project?',
          options: [
            'Never playtest the game at all',
            'Avoid learning how any of the code works',
            'Only ask for 10,000 lines in one vague prompt',
            'As a creative collaborator to brainstorm mechanics, scaffold starter scripts, and debug physics while humans playtest and shape the fun',
          ],
          correctIndex: 3,
          explanation:
            'Iterative playtesting and small AI-assisted slices turn game creation into a fun, educational hands-on project.',
        },
      },
      {
        id: 'm11-q4',
        sectionId: 'm11-s4',
        prompt:
          'You ask an LLM for wiring instructions to connect a temperature sensor to an ESP32 microcontroller. What MUST you verify before powering it on?',
        options: [
          'Cross-check the exact pinout and voltage (3.3V vs 5V) against the official hardware datasheet, because LLMs can hallucinate pin numbers',
          'Just raise the LLM temperature slider',
          'Paint the wires blue',
          'Nothing—LLMs memorize every electronics pinout with 100% accuracy',
        ],
        correctIndex: 0,
        explanation:
          'LLMs frequently hallucinate exact hardware pinouts; checking the real datasheet prevents damaging components or creating hazards.',
        retryVariant: {
          prompt:
            'Before sending an AI-generated 3D model to your 3D printer for a 4-hour print, what should you always do first?',
          options: [
            'Delete the source `.scad` file first',
            'Verify real-world measurements/clearances and inspect the sliced preview layers in your slicer software',
            'Close your eyes and hit Print immediately',
            'Skip measuring the object it needs to fit',
          ],
          correctIndex: 1,
          explanation:
            'Checking physical clearances and inspecting the sliced toolpaths catches floating geometry or sizing mistakes before wasting filament.',
        },
      },
      {
        id: 'm11-q5',
        sectionId: 'm11-s2',
        prompt:
          'Why is running a local object-detection model (like Frigate) on home cameras attractive to home-lab families?',
        options: [
          'It requires a 100-GPU data center',
          'It only detects cartoon mice',
          'It detects useful events like packages or pets locally with zero cloud video uploads and no recurring monthly subscription fees',
          'It streams private indoor cameras to public websites',
        ],
        correctIndex: 2,
        explanation:
          'Compact vision models run efficiently on local home-lab hardware, delivering smart alerts with full household privacy.',
        retryVariant: {
          prompt:
            'What is the smartest way to combine deterministic rules and AI in real-world projects?',
          options: [
            'Replace all math and safety rules with random guesses',
            'Never use deterministic code anywhere',
            'Only use AI when the internet is broken',
            'Use AI for fuzzy language, brainstorming, and code drafting—and deterministic code, validators, and human checks for precision and safety',
          ],
          correctIndex: 3,
          explanation:
            'Pairing probabilistic AI creativity with deterministic verification gets the best of both worlds.',
        },
      },
    ],
    references: [
      {
        title: 'Home Assistant Assist (Local Voice Pipeline)',
        url: 'https://www.home-assistant.io/voice_control/',
        note: 'Official docs for running Whisper + Ollama + Piper locally.',
      },
      {
        title: 'OpenSCAD Parametric 3D CAD',
        url: 'https://openscad.org/documentation.html',
        note: 'Free open-source scriptable 3D CAD tool for 3D printing.',
      },
      {
        title: 'AlphaFold Protein Structure Database',
        url: 'https://alphafold.ebi.ac.uk/',
        note: 'Open database of 200M+ AI-predicted protein structures.',
      },
    ],
  },
];
