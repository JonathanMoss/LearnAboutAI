import type { ModuleDefinition, Profile, ReadingLevel } from '../types/curriculum.ts';
import { CURRICULUM_VERIFIED_DATE, MODULE_REFERENCES } from './references.ts';

export interface DownloadableResource {
  id: string;
  title: string;
  subtitle: string;
  category: 'Family Guide' | 'Home Lab' | 'Safety' | 'Coding' | 'Maker Projects';
  filename: string;
  mime: string;
  printable: boolean;
  content: string;
}

export const DOWNLOADABLE_RESOURCES: DownloadableResource[] = [
  {
    id: 'family-glossary',
    title: 'Family AI Quick-Reference Poster & Glossary',
    subtitle: 'Plain-English definitions of AI, ML, Neural Nets, RL, LLMs, Quantization, Agents & MCP—ideal to print or keep on tablets.',
    category: 'Family Guide',
    filename: 'LearnAboutAI-Family-Quick-Reference.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# LearnAboutAI — Family AI Quick-Reference & Glossary
*Last verified: ${CURRICULUM_VERIFIED_DATE}*

## The Big Picture (From Broad to Specific)
- **Artificial Intelligence (AI):** Any computer system doing tasks that normally take human smarts.
- **Machine Learning (ML):** AI that discovers patterns from example data instead of following hand-coded if/else rules.
- **Deep Learning / Neural Networks:** Layers of tiny math switches ("neurons") connected by learned numbers called **weights** and **biases** (parameters).
- **Reinforcement Learning (RL):** Learning by trial, error, rewards (+points), and penalties (-points)—like our AI Maze Mouse.
- **Neuroevolution:** Evolving whole crowds of neural-network brains using natural selection, crossover, and mutation—like our Walking Bots.
- **Large Language Model (LLM):** A Transformer neural network trained to predict the next piece of text (**token**) using **Self-Attention**.
- **AI Agent:** An LLM equipped with **Tools** and a **Plan → Act → Observe → Reflect** loop to finish multi-step goals.
- **MCP (Model Context Protocol):** The "USB-C for AI"—one open standard connecting AI apps safely to tools, files, and services.

## Key Terms Everyone Should Know
| Term | Plain-English Meaning |
|---|---|
| **Overfitting** | Memorizing practice examples instead of learning the general rule (fails on new tests!). |
| **Token** | A word or piece of a word converted into a number (~4 characters / ~0.75 English words). |
| **Temperature** | Creativity dial: low (0.0–0.2) = precise & predictable; high (0.8–1.2) = creative; very high = chaotic. |
| **Hallucination** | Confident-sounding text an AI invented that isn't true—always check important facts! |
| **Quantization (Q4/Q8)** | Smart rounding of model weights so big AI brains fit on home computers (~70% smaller at Q4_K_M). |
| **Prompt Injection** | Sneaky instructions hidden in text/emails/PDFs trying to hijack an AI agent. |

## Golden Family AI Habits
1. **Co-Pilot, Never Autopilot:** Humans own the final answer—verify dates, math, medical info, and citations.
2. **Protect Private Info:** Never paste passwords, home addresses, or private work secrets into unapproved public AI chats.
3. **Keep Humans on Big Actions:** Always review before an agent sends an email, modifies important files, or buys anything.
`,
  },
  {
    id: 'local-llm-chart',
    title: 'Local LLM Hardware & Quantization Sizing Cheat Sheet',
    subtitle: 'VRAM/Unified Memory sizing table (3B to 70B), quantization trade-offs, bandwidth speed formula, and starter Ollama commands.',
    category: 'Home Lab',
    filename: 'LearnAboutAI-Local-LLM-Hardware-Guide.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# Local LLM Hardware & Quantization Sizing Guide
*Last verified: ${CURRICULUM_VERIFIED_DATE}*

## Quick Memory Formula
\`Total Memory Needed ≈ Model Weights + KV Cache (Context) + ~1 GB Runtime Overhead\`

- **FP16 (16-bit):** ~2.0 GB per Billion parameters (baseline quality, huge footprint)
- **Q8_0 (8-bit):** ~1.06 GB per Billion parameters (virtually lossless)
- **Q4_K_M (4-bit — Home Lab Sweet Spot):** ~0.62 GB per Billion parameters (~95% quality retained, ~3x smaller & faster!)

## Practical Sizing Table (at Q4_K_M, ~8K–16K Context)
| Model Size | Weight Size | Recommended VRAM / Unified Pool | Great Hardware Match | Example Open-Weight Families |
|---|---:|---:|---|---|
| **3B–4B** | ~2.2 GB | 4–6 GB | Everyday Laptop, Mini PC, Pi 5 | Llama 3.2 3B, Qwen 2.5 3B, Gemma 3 4B |
| **7B–8B** | ~4.9 GB | 8 GB | RTX 3060/4060, 16 GB Mac | Llama 3.1 8B, Qwen 3 8B, Mistral 7B |
| **14B** | ~8.7 GB | 12–16 GB | RTX 4070 (12 GB), RTX 4060 Ti 16 GB | Qwen 2.5 14B, Phi-4 14B, DeepSeek-R1 14B |
| **27B–32B** | ~19.8 GB | 24–32 GB | RTX 3090/4090 (24 GB), 32–48 GB Mac | Qwen 2.5 Coder 32B, Gemma 3 27B |
| **70B** | ~43.4 GB | 48–64+ GB | Dual 24 GB GPUs or 64–128 GB Mac | Llama 3.3 70B, Qwen 72B |

## Speed Rule of Thumb
LLM text generation is **memory-bandwidth bound**:
\`Estimated Tokens/sec ≈ (Memory Bandwidth GB/s × 0.7) ÷ Active Model Size (GB)\`
- Keep **100% of layers + KV cache** inside GPU VRAM or Apple Silicon Unified Memory.
- Spilling even 25% of layers into slower DDR4/DDR5 system RAM ("CPU offload") cuts speed dramatically.

## Starter Home Lab Commands (Ollama)
\`\`\`bash
# Pull & chat with a fast 8B local model
ollama run qwen2.5:7b

# Check which layers are on GPU vs CPU right now
ollama ps

# Serve locally for Open WebUI / Home Assistant / LearnAboutAI
# Default API endpoint: http://<homelab-ip>:11434
\`\`\`
`,
  },
  {
    id: 'safety-charter',
    title: 'Family & Workplace AI Safety Charter',
    subtitle: 'Traffic-light data rules (Green / Amber / Red), PII redaction checklist, and defense against indirect prompt injection.',
    category: 'Safety',
    filename: 'LearnAboutAI-AI-Safety-Charter.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# Family & Corporate AI Safety Charter
*Print, customize, and keep next to your workstation or home computer!*

## Traffic-Light Data Classification
- **🟢 GREEN (Public / Non-Sensitive):** Homework concept questions, recipe ideas, public code snippets, general brainstorming.
  - *Allowed on:* Any approved consumer, enterprise, or local AI tool.
- **🟡 AMBER (Internal / Personal Family Docs):** Company project plans, internal meeting notes, family budgets, private journals.
  - *Allowed on:* **Enterprise Zero-Data-Retention (ZDR)** accounts OR **100% Local Home Lab Models** (Ollama) ONLY. Never paste into free consumer accounts!
- **🔴 RED (Secrets, Credentials & Regulated PII):** Passwords, API keys, bank/card numbers, government IDs, customer personal records, medical IDs.
  - *Rule:* **NEVER paste into AI prompts.** Redact with placeholders like \`[CUSTOMER_NAME]\` or \`[REDACTED_KEY]\` first.

## The "Lethal Trifecta" Agent Safeguard
Never let an AI agent combine all three without human confirmation:
1. Reading untrusted external text (emails, websites, third-party PDFs)
2. Accessing private internal files or databases
3. Calling external write/send tools (sending emails, posting online, deleting files, spending money)

## 4-Step Verification Checklist Before Shipping AI Work
- [ ] **PII & Secrets Scrubbed?** No names, keys, or confidential data leaked.
- [ ] **Facts & Numbers Checked?** Dates, calculations, citations, and policies verified against real primary sources.
- [ ] **Tools / Permissions Reviewed?** Every write/external agent action approved intentionally.
- [ ] **Human Ownership Confirmed?** You read, understood, and stand behind the final output.
`,
  },
  {
    id: 'agents-md-template',
    title: 'Starter AGENTS.md File for AI Coding Projects',
    subtitle: 'Drop this ready-to-edit rules file into any software repository so coding agents follow your conventions and safety checks.',
    category: 'Coding',
    filename: 'AGENTS.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# AGENTS.md — Repository Rules for AI Coding Agents

## Project Overview
- **Purpose:** <1-sentence summary of what this app does>
- **Tech Stack:** <e.g., TypeScript, React + Vite, Node 22 + Express, SQLite>
- **Run Tests:** \`npm test\`
- **Typecheck / Build:** \`npm run build\`

## Engineering Principles (Required)
1. **Plan Before Large Edits:** For changes touching >2 files or schema/API contracts, outline a concise plan and wait for confirmation before coding.
2. **Small, Focused Diffs:** Keep edits tightly scoped to the requested task. Do not opportunistically refactor unrelated files.
3. **Never Weaken Tests:** When fixing a bug, reproduce it with a failing test first, fix the root cause, and verify all tests pass without deleting or loosening existing assertions.
4. **Security & Dependencies:**
   - Never hardcode secrets, tokens, or credentials.
   - Always use parameterized SQL queries—never string-concatenate user input into SQL.
   - Do not add new third-party dependencies without confirming the package name exists and explaining why it is needed.
5. **Git Hygiene:** Assume the user reviews every \`git diff\`. Keep code readable, modular, and free of duplicated copy-paste helpers.

## Verification Checklist Before Finishing
- [ ] Typecheck passes with zero errors
- [ ] Automated tests pass (and new behavior is covered)
- [ ] Diff reviewed for edge cases, security, and clarity
`,
  },
  {
    id: 'dev-prompt-testing-guide',
    title: 'AI Software Dev Prompt & Testing Regime Cheat Sheet',
    subtitle: 'Copy-paste 5-part software dev prompt template, layered testing-coverage regime table, Red-Green TDD bug-fix prompt, and skeptical reviewer workflow.',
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
    subtitle: 'Single-page printable desk reference covering models & thinking levels, permission presets (Deny > Ask > Allow), Terminal Sandbox, and top `/` slash commands.',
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
    subtitle: 'Side-by-side comparison of ChatGPT, Gemini, Claude, Perplexity, Antigravity, Claude Code, Codex, Cursor, Copilot, and local Ollama agents—plus token pricing basics.',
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
    subtitle: 'Copy-paste spec-first prompts for OpenSCAD 3D prints, Home Assistant YAML automations, and family weekend game builds.',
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

export function buildModuleStudyGuide(mod: ModuleDefinition, level: ReadingLevel): string {
  const refs = mod.references ?? MODULE_REFERENCES[mod.id] ?? [];
  const sectionsMd = mod.sections
    .map(
      (s, i) => `## ${i + 1}. ${s.title}
*${s.tagline}*

${s.body[level]}

> **Key Takeaway:** ${s.keyTakeaway[level]}

- **Real-World Example:** ${s.realWorldExample}
`
    )
    .join('\n');

  const refsMd =
    refs.length > 0
      ? `\n## Verified Primary Sources & Further Reading\n${refs
          .map((r) => `- [${r.title}](${r.url}) — ${r.note}`)
          .join('\n')}\n`
      : '';

  return `# Module ${mod.order}: ${mod.title}
**Reading Depth:** ${level.toUpperCase()} • **Badge:** ${mod.badgeName} • **Verified:** ${CURRICULUM_VERIFIED_DATE}

${mod.subtitle}

---

${sectionsMd}
## Hands-On Interactive Lab
**${mod.labTitle}** — ${mod.labGoal}
${refsMd}
---
*Exported from LearnAboutAI — Family AI Academy*
`;
}

export function triggerFileDownload(filename: string, content: string, mime = 'text/markdown;charset=utf-8') {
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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineMarkdown(raw: string): string {
  const codeSpans: string[] = [];
  let text = escapeHtml(raw);

  // Protect inline code spans first so bold/italic/link rules don't touch code
  text = text.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Links [label](https://...)
  text = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  // Bold **text**
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic *text*
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  // Restore inline code spans
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_m, i) => codeSpans[Number(i)] ?? '');
  return text;
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block ```
    if (trimmed.startsWith('```')) {
      const lang = escapeHtml(trimmed.slice(3).trim());
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(
        `<pre class="md-code"${lang ? ` data-lang="${lang}"` : ''}><code>${escapeHtml(
          codeLines.join('\n')
        )}</code></pre>`
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      out.push('<hr />');
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote>${quoteLines.map(renderInlineMarkdown).join('<br />')}</blockquote>`);
      continue;
    }

    // Markdown Pipe Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())
    ) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headers
        .map((h) => `<th>${renderInlineMarkdown(h)}</th>`)
        .join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`
        )
        .join('')}</tbody>`;
      out.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // Unordered / Checklist items
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        const isIndented = /^\s{2,}/.test(lines[i]);
        const content = lines[i].replace(/^\s*[-*•]\s+/, '');
        const checkMatch = content.match(/^\[([ xX])\]\s+(.+)$/);
        if (checkMatch) {
          const checked = checkMatch[1].toLowerCase() === 'x';
          items.push(
            `<li class="task-item"><span class="task-box">${checked ? '☑' : '☐'}</span><span>${renderInlineMarkdown(
              checkMatch[2]
            )}</span></li>`
          );
        } else {
          items.push(
            `<li${isIndented ? ' class="sub-item"' : ''}>${renderInlineMarkdown(content)}</li>`
          );
        }
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list items
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const content = lines[i].replace(/^\s*\d+\.\s+/, '');
        items.push(`<li>${renderInlineMarkdown(content)}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s|```|---+$|>|\||\s*[-*•]\s+|\s*\d+\.\s+)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${paraLines.map(renderInlineMarkdown).join(' ')}</p>`);
  }

  return out.join('\n');
}

export function openPrintableHandout(title: string, markdownContent: string) {
  const renderedHtml = renderMarkdownToHtml(markdownContent);
  const safeTitle = escapeHtml(title);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${safeTitle} — LearnAboutAI Handout</title>
<style>
  @page { margin: 16mm; }
  * { box-sizing: border-box; }
  body {
    font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    max-width: 840px;
    margin: 24px auto 48px;
    padding: 0 24px;
    color: #0f172a;
    background: #ffffff;
    line-height: 1.62;
    font-size: 14.5px;
  }
  .print-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: #eef2ff;
    border: 1px solid #c7d2fe;
    border-radius: 12px;
    margin-bottom: 24px;
  }
  .print-bar strong { color: #312e81; font-size: 14px; }
  .print-bar button {
    background: #4f46e5;
    color: #ffffff;
    border: none;
    padding: 8px 16px;
    border-radius: 8px;
    font-weight: 700;
    font-size: 13.5px;
    cursor: pointer;
  }
  .print-bar button:hover { background: #4338ca; }
  article h1 {
    font-size: 26px;
    line-height: 1.25;
    margin: 0 0 8px;
    color: #0f172a;
    border-bottom: 3px solid #6366f1;
    padding-bottom: 10px;
  }
  article h2 {
    font-size: 18px;
    margin: 24px 0 8px;
    color: #1e1b4b;
    page-break-after: avoid;
  }
  article h3 {
    font-size: 15.5px;
    margin: 18px 0 6px;
    color: #334155;
    page-break-after: avoid;
  }
  article p { margin: 0 0 11px; }
  article hr { border: none; border-top: 1px solid #e2e8f0; margin: 20px 0; }
  article ul, article ol { margin: 0 0 14px; padding-left: 22px; }
  article li { margin-bottom: 6px; }
  article li.sub-item { margin-left: 18px; list-style-type: circle; }
  article li.task-item { list-style: none; margin-left: -18px; display: flex; gap: 8px; align-items: baseline; }
  .task-box { font-size: 16px; color: #4f46e5; line-height: 1; }
  article blockquote {
    margin: 12px 0 16px;
    padding: 10px 14px;
    border-left: 4px solid #6366f1;
    background: #f8fafc;
    border-radius: 0 8px 8px 0;
    color: #1e293b;
  }
  article code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.88em;
    background: #f1f5f9;
    padding: 2px 5px;
    border-radius: 4px;
    color: #312e81;
  }
  article pre.md-code {
    background: #0f172a;
    color: #f8fafc;
    padding: 12px 14px;
    border-radius: 9px;
    overflow-x: auto;
    margin: 10px 0 16px;
    white-space: pre-wrap;
    page-break-inside: avoid;
  }
  article pre.md-code code {
    background: transparent;
    color: inherit;
    padding: 0;
    font-size: 12.5px;
  }
  article table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0 18px;
    font-size: 13px;
    page-break-inside: avoid;
  }
  article th, article td {
    border: 1px solid #cbd5e1;
    padding: 8px 10px;
    text-align: left;
    vertical-align: top;
  }
  article th {
    background: #f1f5f9;
    font-weight: 700;
    color: #0f172a;
  }
  article tr:nth-child(even) td { background: #f8fafc; }
  article a { color: #4f46e5; text-decoration: none; font-weight: 600; }
  @media print {
    .print-bar { display: none; }
    body { margin: 0; padding: 0; max-width: none; }
    article pre.md-code { background: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1; }
  }
</style>
</head>
<body>
  <div class="print-bar">
    <strong>🧠 LearnAboutAI — Formatted Printable Guide</strong>
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <article>${renderedHtml}</article>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function buildMasteryCertificateSvg(
  profile: Profile,
  masteredModules: ModuleDefinition[],
  totalVisible: number
): string {
  const safeName = profile.name.replace(/[<>&"]/g, '');
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const badgeLine =
    masteredModules.length > 0
      ? masteredModules.map((m) => m.badgeName).slice(0, 6).join(' • ') +
        (masteredModules.length > 6 ? ` + ${masteredModules.length - 6} more` : '')
      : 'AI Explorer In Progress';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="50%" stop-color="#10b981"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <rect width="960" height="640" rx="24" fill="url(#bg)"/>
  <rect x="26" y="26" width="908" height="588" rx="18" fill="none" stroke="url(#gold)" stroke-width="4"/>
  <rect x="40" y="40" width="880" height="560" rx="12" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>

  <text x="480" y="106" text-anchor="middle" fill="#a5b4fc" font-family="system-ui, sans-serif" font-size="18" font-weight="700" letter-spacing="4">LEARNABOUTAI • FAMILY AI ACADEMY</text>
  <text x="480" y="168" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="44" font-weight="700">Certificate of AI Mastery</text>
  <text x="480" y="220" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="19">This proudly recognizes that</text>

  <text x="480" y="294" text-anchor="middle" fill="#fbbf24" font-family="Georgia, serif" font-size="52" font-weight="700">${safeName}</text>
  <line x1="250" y1="316" x2="710" y2="316" stroke="url(#gold)" stroke-width="2.5"/>

  <text x="480" y="366" text-anchor="middle" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="21">
    has mastered ${masteredModules.length} of ${totalVisible} AI Academy Modules (${profile.readingLevel.toUpperCase()} Depth)
  </text>
  <text x="480" y="412" text-anchor="middle" fill="#6ee7b7" font-family="system-ui, sans-serif" font-size="16" font-weight="600">
    ${badgeLine.replace(/[<>&]/g, '')}
  </text>

  <rect x="170" y="458" width="620" height="68" rx="12" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)"/>
  <text x="480" y="488" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="14">
    Covering Machine Learning, Neural Networks, Reinforcement Learning, Neuroevolution,
  </text>
  <text x="480" y="510" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="14">
    LLMs, Local AI Hardware, AI Agents, MCP, Real-World Projects &amp; Responsible AI
  </text>

  <text x="120" y="572" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="14">Issued: ${dateStr}</text>
  <text x="840" y="572" text-anchor="end" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="14">Self-Hosted Home Lab Edition</text>
</svg>`;
}
