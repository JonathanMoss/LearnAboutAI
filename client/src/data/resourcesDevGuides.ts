import { CURRICULUM_VERIFIED_DATE } from '@learn-about-ai/shared';
import type { DownloadableResource } from './resources.ts';

export const DEV_DOWNLOADABLE_RESOURCES: DownloadableResource[] = [
  {
    id: 'dev-prompt-testing-guide',
    title: 'AI Software Dev Prompt & Testing Regime Cheat Sheet',
    subtitle:
      'Copy-paste 5-part software dev prompt template, layered testing-coverage regime table, Red-Green TDD bug-fix prompt, and skeptical reviewer workflow.',
    category: 'Coding',
    filename: 'LearnAboutAI-AI-Dev-Prompt-and-Testing-Guide.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# AI Software Dev Prompting & Testing Regime Cheat Sheet
*Last verified: ${CURRICULUM_VERIFIED_DATE}*

## 1. The 5-Part Software Dev Prompt Blueprint
\`\`\`text
Goal: <1–2 sentences stating the exact feature, bug fix, or refactor>

Context & Scope:
- Inspect and follow patterns in: <exact file paths / modules>
- Do NOT touch unrelated files.

Acceptance Criteria ("Done" looks like):
- <Observable behavior 1>
- <Observable behavior 2 & error behavior>

Constraints & Non-Goals:
- No new dependencies without asking first.
- Security/invariants: <e.g., parameterized SQL, no secrets, pure functions>.

Collaboration & Testing Regime:
- First list assumptions/edge cases and propose a concise plan; wait for approval before editing.
- Write unit tests (boundaries, nulls, extremes) + integration tests (real DB/API + 400/404/409 error paths).
- Do NOT mock away the logic under test and NEVER weaken/delete existing assertions.
- Run <exact typecheck, lint, test & build commands> and report exact results.
\`\`\`

## 2. Specifying Your Testing Coverage Regime (Avoiding "Vanity Coverage")
| Test Layer | What to Ask AI to Verify | Classic AI Pitfall to Prevent |
|---|---|---|
| **Unit Tests** | Pure logic, math, parsers, empty/null/max boundaries | Testing only one easy "happy path" input |
| **Integration / API** | Real DB queries, auth, HTTP 400/401/404/409, persistence | Mocking out the database or function under test |
| **E2E / Smoke** | Critical user flow against the real built app/container | Skipping live runtime/build checks |
| **Static Gates** | Strict TypeScript (\`tsc --noEmit\`), linter, dependency audit | Introducing \`any\` casts or hallucinated packages |

## 3. Red-Green TDD Bug-Fix Prompt
\`\`\`text
Bug: <exact reproduction steps & observed vs. expected behavior>
Process:
1. Reproduce the bug with a minimal failing automated test first and show me the failure output.
2. Explain the root cause in 2–3 sentences.
3. Implement the smallest clean fix without altering existing test assertions.
4. Run the full test suite and typecheck to confirm zero regressions.
\`\`\`

## 4. Working Collaboratively With AI Day-to-Day
- **Plan Mode First, Edit Mode Second:** Resolve architecture and edge cases *before* touching 10 files.
- **Git Checkpoint Before Every Task:** Commit clean state so \`git diff\` isolates AI changes cleanly.
- **The 2-Attempt Rollback Rule:** If an AI loops on a bug after 2–3 patches, revert to your Git checkpoint and start a fresh thread with cleaner context instead of arguing for 15 turns.
- **Fresh-Session Skeptical Reviewer:** Paste your \`git diff\` into a brand-new chat and ask: *"Review this diff as a skeptical senior security & QA engineer. Find edge cases, missing negative tests, race conditions, or duplicated logic."*
`,
  },
  {
    id: 'antigravity-one-pager',
    title: 'Google Antigravity Quick-Reference One-Pager (v2.4.31)',
    subtitle:
      'Single-page printable desk reference covering models & thinking levels, permission presets (Deny > Ask > Allow), Terminal Sandbox, and top `/` slash commands.',
    category: 'Coding',
    filename: 'LearnAboutAI-Google-Antigravity-One-Pager.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# Google Antigravity — Quick-Reference One-Pager
*Baseline: **v2.4.31** • Official Docs: [antigravity.google/docs](https://antigravity.google/docs/cheatsheet)*

## 1. Choosing Your Model & Thinking Level
| Model | Best Used For | Thinking Levels | Typical Plan Access |
|---|---|---|---|
| **Gemini 4 Hydrogen** | Fast edits, quick Q&A, lightweight tasks | \`Low\`, \`Medium\`, \`High\`, \`Extra\` (\`xhigh\`) | All plans (Free / Plus / Pro / Enterprise) |
| **Gemini 4 Carbon** | Strong everyday multi-file engineering | \`Low\`, \`Medium\`, \`High\` | Paid Pro / Ultra / Team / PAYG / Enterprise |
| **Gemini 4 Neon** | Flagship deep reasoning, hard bugs & architecture | \`Low\`, \`Medium\`, \`High\`, \`Extra\` (\`xhigh\`) | Paid Pro / Ultra / Team / PAYG / Enterprise |
| **Orchestrator** | Pairs a top planner (Neon/Carbon) + fast executor (Hydrogen) | Automatic planner/executor split | Paid Pro / Ultra / Team / PAYG / Enterprise |

- **Effort Rule of Thumb:** \`Low\` = quick lookups/typos • \`Medium\` = daily tasks • \`High\` = multi-file design & refactors • \`Extra\` (\`xhigh\` via \`/effort\` in CLI) = gnarly race conditions & complex architecture.
- **Check Quota:** **Settings → Usage** (App) or \`/usage\` (CLI).

## 2. Permissions & Terminal Sandbox (**Deny > Ask > Allow**)
Rules always follow strict precedence: **Deny overrides Ask; Ask overrides Allow**—layered on top of your App preset (**Settings → Permissions**):

| Preset | Terminal Sandbox | Commands & Files | MCP & Web | When to Use |
|---|---|---|---|---|
| **Request Review** *(default)* | ON (workspace/temp, no network) | Safe sandboxed cmds run; outside/network asks | Ask | Best everyday default for safety |
| **Auto** | ON | Safe reversible cmds auto-run; risky/hidden paths (\`.git\`, \`mcp_config.json\`) ask | Ask | Balanced flow on trusted repos |
| **Turbo** (\`always-proceed\`) | OFF | Unrestricted terminal & full filesystem | Allowed | Disposable/isolated test boxes ONLY |

- **Best Practice:** Stay on **Request Review** or **Auto** and allowlist trusted commands (e.g., \`npm test\`) instead of switching to Turbo.
- **Separate Stores:** App (**Settings → Permissions**), CLI (\`~/.gemini/antigravity-cli/settings.json\`), and Remote Agents manage rules separately.

## 3. Essential Slash Commands (\`/\`) & Context Shortcuts
| Command | Purpose | Surfaces |
|---|---|---|
| \`/plan\` / \`/grill-me\` | Interview requirements & draft an approved plan before editing (\`/plan /grill-me <task>\`) | App, CLI, IDEs |
| \`/browser\` | Live UI testing, clicking & visual verification in built-in browser or Chrome | App, CLI, IDEs |
| \`/goal\` | Run autonomously without pausing until the goal is verified complete | App, CLI, IDEs |
| \`/btw\` | Ask a read-only side question without interrupting or polluting chat history | App, CLI, IDEs |
| \`/compact\` | Summarize a long conversation into a crisp checkpoint to free context | App, CLI |
| \`/learn\` | Save session corrections as reusable rules or skills (with your approval) | App, CLI, IDEs |
| \`/swarm\` / \`/run-workflow\` | Coordinate multiple agents in parallel or staged pipelines | App, CLI |
| \`/schedule\` / \`/automation\` | One-shot timers or recurring background cron automations | App, CLI, Web |
| \`/effort\` / \`/permissions\` / \`/usage\` | Configure reasoning effort, permission rules & quota right in \`agy\` CLI | CLI |

- **\`@\` Mentions:** Type \`@\` to attach exact files, folders, rules, past chats, or MCP tools—and invoke any installed skill via \`/<skill-name>\`.
`,
  },
  {
    id: 'agents-cost-guide',
    title: 'Available AI Agents: Pros, Cons & Cost Comparison Sheet',
    subtitle:
      'Side-by-side comparison of ChatGPT, Gemini, Claude, Perplexity, Antigravity, Claude Code, Codex, Cursor, Copilot, and local Ollama agents—plus token pricing basics.',
    category: 'Family Guide',
    filename: 'LearnAboutAI-Agents-Comparison-and-Costs.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# Available AI Agents: Pros, Cons & Cost Comparison
*Last verified: ${CURRICULUM_VERIFIED_DATE} — check vendor pages for current promotions & quotas.*

## Quick Token Primer (How AI Pricing Works)
- **1 Token** ≈ 4 English characters (~750 words ≈ 1,000 tokens).
- **Input Tokens** = everything sent to the model (your prompt + files + conversation history).
- **Output Tokens** = what the model writes back (usually priced **3–5× higher** than input tokens).
- **Why Agents Cost More Than Chatbots:** Every tool-call loop turn re-sends the growing conversation history. **Prompt Caching** cuts repeated input cost by ~75–90%.

## Comparison of Popular Available Agents
| Agent / Platform | Best For | Pros | Cons | Typical Cost Model |
|---|---|---|---|---|
| **ChatGPT / Gemini / Claude** | Everyday learning, writing, Deep Research, personal productivity | Zero setup, top reasoning, web & file tools | Consumer tiers lack enterprise data contracts; rate limits on heavy runs | Free tier • ~$20/mo Standard • ~$100–$200/mo Heavy Pro |
| **Perplexity** | Fast cited research & fact-checking | Inline clickable web sources on every answer | Not for local code editing or terminal tasks | Free tier • ~$20/mo Pro |
| **Antigravity / Claude Code / Codex** | Autonomous multi-file software engineering | Reads whole repos, runs tests & Docker, MCP tools | Heavy loops burn token quotas quickly; needs Git checkpoints & review | Bundled in ~$20–$200/mo plans or Pay-As-You-Go API |
| **Cursor / GitHub Copilot** | Day-to-day IDE coding + inline autocomplete | Smooth in-editor diffs and tab completions | Monthly request limits on frontier models | Free starter • ~$10–$40/mo Pro |
| **Cline / Aider / OpenCode + Ollama** | Private, customizable open-source coding | $0/token locally, no vendor lock-in, works offline | Needs strong local GPU (24 GB+ VRAM) for larger coding models | $0/token local (hardware + power) or BYO API key |
| **Home Assistant Assist + n8n** | Smart-home voice & household automations | 100% LAN privacy, reliable deterministic rules | Initial home-lab setup required | Free open-source self-hosted |
`,
  },
  {
    id: 'maker-prompt-pack',
    title: 'Home Lab, 3D Printing & Game Creation Prompt Pack',
    subtitle:
      'Copy-paste spec-first prompts for OpenSCAD 3D prints, Home Assistant YAML automations, and family weekend game builds.',
    category: 'Maker Projects',
    filename: 'LearnAboutAI-Maker-Project-Prompts.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# LearnAboutAI — Home Lab & Maker Project Prompt Pack

## 1. Parametric 3D Printable Part (OpenSCAD)
\`\`\`text
Act as an expert OpenSCAD engineer. Write a clean, commented, parametric .scad file for:
- Object: <e.g., Under-desk headphone hook / Raspberry Pi 5 VESA mount>
- Exact measured dimensions (mm): <width, depth, thickness>
- Fit clearance tolerance: +0.4 mm on mating slots
- Minimum wall thickness: 3.5 mm for PLA/PETG strength
- Put all dimensions as named variables at the top of the file and ensure manifold geometry printable without supports where possible.
\`\`\`

## 2. Privacy-First Home Assistant Automation (YAML)
\`\`\`text
Write a Home Assistant automation in valid modern YAML.
- Goal: <e.g., Notify phones & speak locally via tts.piper when washing machine power stays below 4W for 3 minutes between 07:30 and 21:30>
- My exact entity IDs:
  - <sensor.washer_plug_power>
  - <media_player.kitchen_speaker>
- Constraints: Deterministic triggers/conditions only, mode: single, no cloud services required, and include a brief checklist of what to test in Developer Tools.
\`\`\`

## 3. Family Weekend Indie Game (Small Slices!)
\`\`\`text
We are building a small 2D family game in <Godot 4 / HTML5 Canvas + TypeScript>:
- Theme & Core Loop: <1-2 sentences>
- Controls: <arrow keys / WASD + space>
- Build ONLY Slice 1 right now: player movement, simple colored shapes, and a smooth 60 FPS loop so we can playtest the feel immediately.
- Explain in plain English how the physics variables work so an 11-year-old can tweak gravity and jump height!
\`\`\`

## 4. Physical-World Maker Safety Reminder
- Always measure real objects with calipers/ruler and preview sliced layers before 3D printing.
- Always verify microcontroller pinouts & voltage (3.3V vs 5V) against the official manufacturer datasheet—never rely on AI memory alone.
`,
  },
];
