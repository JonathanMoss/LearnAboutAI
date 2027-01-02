import type { ModuleDefinition } from '../../types/curriculum.js';

export const ANTIGRAVITY_MODULES: ModuleDefinition[] = [
  {
    id: 'm12',
    order: 12,
    shortTitle: 'Google Antigravity',
    title: 'Using Google Antigravity (v2.4.31 Baseline)',
    subtitle:
      'Master model & thinking-level selection, permission presets & sandboxing, and slash commands in Google Antigravity.',
    track: 'antigravity',
    prerequisites: ['m8', 'm10'],
    estimatedMinutes: 15,
    lastReviewed: '2026-12-15',
    badgeName: 'Antigravity Pilot',
    badgeIcon: 'Rocket',
    accent: '#0284c7',
    labType: 'antigravity-studio',
    labTitle: 'Google Antigravity Configurator & Permission Simulator (v2.4.31)',
    labGoal:
      'Match models & effort levels to real coding tasks, test Deny > Ask > Allow permission rules across Request Review / Auto / Turbo presets, and explore slash commands!',
    sections: [
      {
        id: 'm12-s1',
        title: 'Inside Google Antigravity (v2.4.31 Baseline)',
        tagline:
          'An AI-first development workspace spanning desktop App, CLI, IDE extensions, and cloud Remote Agents.',
        body: {
          explorer:
            'Google Antigravity is like a mission-control center for building software with AI! Instead of copy-pasting code back and forth from a browser chat window, Antigravity lets an AI agent see your project files, draw plans, test web pages in a built-in browser, and run terminal checks right beside you.\n\nYou can use it in the desktop **Antigravity App**, in a terminal with the **`agy` CLI**, inside code editors like VS Code or JetBrains, or even steer it from your phone! This module uses **v2.4.31** as a baseline reference.',
          standard:
            'Google Antigravity (baseline **v2.4.31**) unifies agentic software development across surfaces:\n• **Antigravity App:** Parallel desktop workspace featuring Projects (with isolated Git worktrees), a Chat Canvas, and a live side panel for Artifacts, Diffs, Terminals, Subagents, and built-in Browser preview.\n• **Antigravity CLI (`agy`):** Fast terminal interface ideal for SSH sessions, scripts, and keyboard-first workflows.\n• **IDE Extensions & Antigravity IDE:** Inline editing, Tab completions, and sidebar agents in VS Code, JetBrains, Android Studio, Zed, Xcode, Visual Studio, and Eclipse.\n• **Context Superpowers:** Type `@` to attach exact files, folders, rules, past conversations, or MCP servers; drag-and-drop screenshots; and organize work into reviewable Markdown Artifacts.',
          pro: "Grounded in **v2.4.31** conventions, Antigravity separates local execution (Antigravity App / `agy` CLI / SSH remote workspaces / Remote Control from mobile) from cloud-hosted **Remote Agents** (isolated Google-managed sandboxes that keep running with your laptop closed).\n\nBecause Antigravity ships rapid updates across App, CLI, and model catalogs, anchor your team's workflows to your installed baseline (`v2.4.31`) while checking `/changelog` or `antigravity.google/docs` when adopting newer capabilities, plugins, skills, or hooks.",
        },
        keyTakeaway: {
          explorer:
            'Google Antigravity connects AI directly to your workspace, terminal, and browser across the desktop App, CLI, and code editors.',
          standard:
            'Antigravity (v2.4.31 baseline) unifies Projects, Artifacts, `@` context mentions, MCP tools, and multi-surface workflows across App, CLI (`agy`), and IDEs.',
          pro: 'Treat Antigravity as an extensible agent platform—combining local/SSH workspaces, cloud Remote Agents, Plugins/Skills, and version-aware verification (`/changelog`).',
        },
        realWorldExample:
          'This entire LearnAboutAI platform—plan artifact, 12 modules, Docker build, automated tests, and live browser QA—was built right inside Google Antigravity!',
      },
      {
        id: 'm12-s2',
        title: 'Selecting the Right Model & Thinking Level',
        tagline: 'Balancing speed, quota efficiency, and deep multi-step reasoning on every task.',
        body: {
          explorer:
            'Right underneath the prompt box in Antigravity, you can pick **which AI brain** to use AND **how hard it should think**!\n\nThink of it like choosing a bicycle vs. a rocket:\n• **Gemini Hydrogen / Helium:** Quick and nimble—great for fast questions, tiny edits, and available on every plan.\n• **Gemini Carbon & Gemini Neon:** Heavy-duty thinkers for big plans, tricky bugs, and complex apps (paid Pro/Ultra/Enterprise plans).\n• **Orchestrator:** A smart tag-team where a big planner brain draws the blueprint and a fast builder brain executes the steps!\n\nYou also pick a **Thinking Level**: `Low` (super fast), `Medium` (balanced), `High` (deep thinking), or `Extra` (maximum brainpower for really tough puzzles!).',
          standard:
            'Choosing the right model and thinking level saves both time and quota:\n• **Gemini 4 Neon:** Flagship Gemini reasoning model—best for complex architecture, tricky multi-file debugging, and critical design decisions (paid Google AI Pro/Ultra, Team, PAYG, Enterprise).\n• **Gemini 4 Carbon:** Frontier reasoning model for strong everyday engineering on paid/enterprise tiers.\n• **Gemini 4 Hydrogen & Gemini Helium:** Fast, responsive models available across all plans (including Free & Plus)—ideal for quick edits, summaries, and straightforward tasks.\n• **Orchestrator:** Pairs a top planner model (e.g., Neon or Carbon) with a faster executor model (e.g., Hydrogen) automatically.\n• **Partner Models:** Eligible paid plans also offer partner reasoning models (e.g., Claude Sonnet / Opus thinking).\n\n**Thinking / Effort Levels (`Low`, `Medium`, `High`, `Extra`):**\nMost adjustable models offer `Low`, `Medium`, and `High`; **Neon**, **Helium**, and **Hydrogen** add **`Extra`** (`xhigh` in CLI via `/effort` or `--effort xhigh`) for maximum reasoning depth. Your selection persists between turns—switching mid-run applies on the next turn. Track quota anytime in **Settings → Usage** (App) or `/usage` (CLI).',
          pro: 'Optimize latency and quota consumption by matching reasoning budget to task entropy:\n• Use **Hydrogen/Helium (`Low`/`Medium`)** for deterministic mechanical refactors, boilerplate, and quick lookups.\n• Use **Neon/Carbon (`High`)** for cross-module architecture, security audits, and unfamiliar codebases; reserve **`Extra` (`xhigh`)** for subtle concurrency bugs, algorithmic correctness, or high-stakes migrations.\n• Use **Orchestrator** for long-horizon tasks where planning benefits from frontier reasoning while repetitive file execution benefits from fast throughput.\n• Note plan/billing differences: Personal Google AI plans track 5-hour/weekly quotas (plus optional Google One AI credits), whereas Google Workspace Team/PAYG and Gemini Enterprise manage shared quotas and credits centrally via Admin Console.',
        },
        keyTakeaway: {
          explorer:
            'Pick faster models (`Hydrogen`/`Low`) for quick jobs, deeper brains (`Neon`/`High` or `Extra`) for hard bugs, or `Orchestrator` to team them up!',
          standard:
            'Match model (`Hydrogen`, `Carbon`, `Neon`, `Orchestrator`) and thinking level (`Low`, `Medium`, `High`, `Extra`/`xhigh`) to task complexity to maximize quality and save quota.',
          pro: 'Right-sizing model tier and thinking effort—switching dynamically per phase and monitoring `/usage`—delivers frontier accuracy without wasting quota or latency.',
        },
        realWorldExample:
          'Start a tough refactor on Neon (High) with `/plan`, then switch to Medium or Orchestrator once the step-by-step plan is locked in!',
      },
      {
        id: 'm12-s3',
        title: 'Permissions, Terminal Sandbox & Rule Precedence',
        tagline:
          'Staying safe while moving fast—how Request Review, Auto, Turbo, and Deny > Ask > Allow work.',
        body: {
          explorer:
            "Just like you wouldn't hand a brand-new helper the keys to the whole house on day one, Antigravity lets you set clear **Permission Rules**!\n\nEvery action is checked in one strict order: **Deny beats Ask, and Ask beats Allow** (`Deny > Ask > Allow`).\n\nYou also choose a safety mode in **Settings → Permissions**:\n• **Request Review (Default & Safest):** Runs safe project commands inside a protective **Terminal Sandbox** (no internet!) and asks you before touching outside files, websites, or MCP tools.\n• **Auto:** Automatically approves safe, reversible steps while still asking before risky or permanent changes.\n• **Turbo:** Turns off the sandbox and lets the agent run freely—only use in throwaway test environments!",
          standard:
            'Antigravity layers explicit **Deny / Ask / Allow** rules (evaluated in strict precedence: **Deny > Ask > Allow**) on top of three App permission presets (**Settings → Permissions**):\n1. **Request Review *(Default)*:** Terminal Sandbox enabled (workspace + temp dirs, **no network**). Safe sandboxed commands run cleanly; anything needing network, host access, outside-workspace files, or MCP/Web asks your approval.\n2. **Auto:** Keeps the Terminal Sandbox enabled and automatically evaluates outside commands—letting safe, reversible actions proceed while still prompting on destructive actions, non-VCS overwrites, hidden/config paths (`.git`, `.vscode`, `hooks.json`, `mcp_config.json`), and MCP/Web.\n3. **Turbo (`always-proceed`):** Disables the sandbox and allows unrestricted filesystem, terminal, and web actions—use only in isolated or disposable sandboxes.\n\n**Key Operational Details (v2.4.31 Baseline):**\n• **Allowlist instead of switching to Turbo:** Stay on Request Review or Auto and allowlist specific safe commands (like `npm test`) or trusted read-only MCP servers.\n• **Project-Level Overrides:** Per-project settings override global defaults so sensitive production repos stay locked down while scratch projects move faster.\n• **Separate Stores:** Antigravity App (**Settings → Permissions**) and CLI (`~/.gemini/antigravity-cli/settings.json` / `/permissions`) store rules separately, and cloud **Remote Agents** maintain their own permission preset.',
          pro: 'Defense-in-depth in Antigravity combines OS-level **Terminal Sandboxing** (network-isolated workspace + temp jail) with deterministic rule precedence (**Deny > Ask > Allow**).\n\nHardening checklist for daily and corporate use:\n• Keep **Request Review** or **Auto** globally; never enable **Turbo** on machines holding production credentials, SSH keys, or personal finance files.\n• Add explicit **Deny** rules for catastrophic commands or sensitive directories—because Deny always overrides Allow and presets.\n• Audit **Workspace Trust** before enabling repo-scoped MCP servers, hooks, or plugins in untrusted cloned repositories.\n• Remember surface isolation: App UI rules do not sync into `~/.gemini/antigravity-cli/settings.json`, and CLI also offers `accept-edits` mode.',
        },
        keyTakeaway: {
          explorer:
            'Rules always follow Deny > Ask > Allow! Stick with Request Review or Auto (with Terminal Sandbox on) instead of Turbo.',
          standard:
            'Use Request Review or Auto with Terminal Sandbox enabled, add targeted Allow rules for trusted dev commands, and rely on strict Deny > Ask > Allow precedence.',
          pro: 'Enforce least privilege via Terminal Sandbox + Deny > Ask > Allow overrides, project-scoped policies, Workspace Trust checks, and separate App/CLI/Remote rule awareness.',
        },
        realWorldExample:
          'Instead of flipping on Turbo because `npm test` keeps prompting, stay on Auto/Request Review and allowlist `npm test` while keeping `git push` on Ask!',
        callout: {
          label: 'Golden Permission Rule',
          text: 'Never switch to Turbo just to quiet one repetitive prompt—keep the Terminal Sandbox active and add a targeted Allow rule for that specific safe command instead!',
          tone: 'warning',
        },
      },
      {
        id: 'm12-s4',
        title: 'Slash Commands (`/`) & Power Workflows',
        tagline:
          'Type `/` to unlock structured planning, browser QA, context compaction, multi-agent delegation, and persistent learning.',
        body: {
          explorer:
            "Typing `/` in the Antigravity prompt box pops open a superpower shortcut menu! Here are the favorite family & builder commands:\n• **`/plan`** — Asks the AI to map out a clear blueprint BEFORE changing any code.\n• **`/grill-me`** — The AI interviews you one quick question at a time so nothing gets guessed wrong! (Combine them: `/plan /grill-me`!)\n• **`/browser`** — Sends a browser helper agent to open your web app, click buttons, and verify it actually works!\n• **`/compact`** — Tidies up a super long chat so the AI stays sharp and doesn't run out of memory.\n• **`/btw`** — Ask a quick side question without interrupting what the agent is doing!\n• **`/learn`** — Teaches Antigravity a new rule or habit whenever you correct it!",
          standard:
            'Slash commands trigger structured workflows consistently across Antigravity App, CLI, and IDE extensions:\n• **Plan Before Building:** `/plan` (explore codebase & draft reviewable plan) and `/grill-me` (interactive design interview—combine as `/plan /grill-me <task>`).\n• **Delegate & Verify:** `/browser` (live UI testing & screenshots), `/goal` (work autonomously until verified complete), `/schedule` (in-session timer/cron), `/automation` (recurring background task), `/swarm` & `/teamwork` & `/boost` (multi-agent coordination and deep reasoning), `/run-workflow` (code-driven parallel agent pipelines).\n• **Manage Sessions & Context:** `/btw` (read-only side question without polluting main history), `/compact` (summarize long context into a clean checkpoint), plus CLI `/diff`, `/context`, `/resume`, and `/effort`.\n• **Customize & Learn:** `/learn` (turn corrections into reusable rules or skills with your approval), `/plugin`, `/theme`, `/antigravity-guide`, plus any installed **Skill** (`SKILL.md`) automatically appears as `/<skill-name>`!',
          pro: 'Compose slash commands into a repeatable engineering lifecycle:\n1. **Align:** `/plan /grill-me` to resolve ambiguities before touching files.\n2. **Execute & Verify:** Bound edits with tests and invoke `/browser` for live E2E visual verification, or `/swarm` / `/run-workflow` for parallelizable multi-module work.\n3. **Maintain Signal:** Use `/btw` for out-of-band lookups (zero main-context pollution) and `/compact <focus>` at milestone boundaries.\n4. **Compound Knowledge:** Run `/learn` after solving subtle repo quirks so corrections persist into rules/skills (`SKILL.md`), and inspect `/usage` or `/permissions` (CLI) to audit spend and access.',
        },
        keyTakeaway: {
          explorer:
            'Type `/` for instant superpowers: `/plan` & `/grill-me` before coding, `/browser` to test UIs, `/compact` for long chats, `/btw` for side questions, and `/learn` to save habits!',
          standard:
            'Use slash commands to enforce discipline: `/plan` + `/grill-me` to align, `/browser` & `/goal` to execute/verify, `/btw` & `/compact` to keep context clean, and `/learn` to persist rules.',
          pro: 'Slash commands codify high-leverage workflows—combining pre-code alignment (`/plan /grill-me`), context hygiene (`/btw`, `/compact`), verification (`/browser`), and compounding customization (`/learn`, custom `/<skill-name>`).',
        },
        realWorldExample:
          'When a conversation grows long after building 3 features, running `/compact Keep the API schema and test findings; next we add CSV export` frees context while keeping key facts!',
      },
    ],
    quiz: [
      {
        id: 'm12-q1',
        sectionId: 'm12-s1',
        prompt: 'In Google Antigravity, what does typing `@` in the chat prompt box let you do?',
        options: [
          'Attach specific context directly—such as files, folders, rules, past conversations, or MCP servers',
          'Switch your operating system from Linux to Windows',
          'Delete your Git repository',
          'Shut down your computer immediately',
        ],
        correctIndex: 0,
        explanation:
          '`@` mentions give the agent exact, high-signal context (files, folders, rules, conversations, or MCP servers) without copy-pasting.',
        retryVariant: {
          prompt:
            "How do Antigravity's cloud-hosted Remote Agents differ from local App/CLI sessions?",
          options: [
            'They are identical with no differences',
            'Remote Agents run autonomously in an isolated Google-managed cloud environment even when your laptop is closed, whereas local sessions run directly on your machine',
            'Remote Agents cannot edit code',
            'Local sessions require zero electricity',
          ],
          correctIndex: 1,
          explanation:
            'Remote Agents execute in isolated cloud environments independently of your laptop, while local App/CLI sessions operate on your local workspace and toolchains.',
        },
      },
      {
        id: 'm12-q2',
        sectionId: 'm12-s2',
        prompt:
          'Which model and thinking-level pairing makes the most sense for a quick 2-line typo fix vs. debugging a complex multi-file race condition?',
        options: [
          'Model and thinking level never affect speed or reasoning depth',
          'Use Extra (`xhigh`) on every 2-line typo and Low on complex race conditions',
          'Use a fast model/effort (e.g., Hydrogen at Low/Medium) for quick edits, and a deep reasoning model (e.g., Neon at High or Extra/`xhigh`) for complex bugs',
          'Always disable thinking levels completely',
        ],
        correctIndex: 2,
        explanation:
          'Matching model tier and thinking level (`Low`/`Medium`/`High`/`Extra`) to task difficulty gives fast turnaround on simple work and deep accuracy on hard bugs.',
        retryVariant: {
          prompt: 'What does selecting the "Orchestrator" model option in Google Antigravity do?',
          options: [
            'Turns off all tool permissions',
            'Limits responses to 10 words',
            'Plays classical music while compiling',
            'Pairs a strong planner model (like Gemini 4 Neon or Carbon) with a faster executor model (like Gemini 4 Hydrogen) in the same conversation',
          ],
          correctIndex: 3,
          explanation:
            'Orchestrator combines high-depth planning with fast execution automatically within one conversation.',
        },
      },
      {
        id: 'm12-q3',
        sectionId: 'm12-s3',
        prompt:
          'If a command matches BOTH an Allow rule and a Deny rule in Google Antigravity permissions, what happens?',
        options: [
          'Deny wins—Antigravity evaluates rules in strict precedence: Deny > Ask > Allow',
          'Antigravity flips a coin',
          'It switches to Turbo mode automatically',
          'Allow wins because it was added last',
        ],
        correctIndex: 0,
        explanation:
          'Permission precedence is always strict: Deny overrides Ask, and Ask overrides Allow.',
        retryVariant: {
          prompt:
            'You want `npm test` to stop prompting for approval on every run without weakening overall security. What is the safest approach?',
          options: [
            'Switch globally to Turbo (`always-proceed`) and disable the Terminal Sandbox',
            'Stay on Request Review or Auto (keeping Terminal Sandbox enabled) and add a targeted Allow rule for `npm test`',
            'Delete all Deny rules',
            'Share your admin password in chat',
          ],
          correctIndex: 1,
          explanation:
            'Allowlisting specific trusted commands preserves Terminal Sandbox isolation and human prompts on risky actions.',
        },
      },
      {
        id: 'm12-q4',
        sectionId: 'm12-s3',
        prompt:
          'What is a key difference between the "Request Review" / "Auto" presets and "Turbo" mode in the Antigravity App?',
        options: [
          'Request Review automatically deletes `.git` folders',
          'All three presets behave identically',
          'Request Review and Auto keep the isolated Terminal Sandbox enabled (and ask on risky/external actions), whereas Turbo disables the sandbox and permits unrestricted filesystem, terminal, and web actions',
          'Turbo mode disables all terminal commands permanently',
        ],
        correctIndex: 2,
        explanation:
          'Turbo removes sandbox isolation and approval gates—making Request Review or Auto far safer for normal development machines.',
        retryVariant: {
          prompt:
            'True or false: Permission rules saved in the Antigravity App UI (`Settings > Permissions`) automatically overwrite `~/.gemini/antigravity-cli/settings.json` for the CLI.',
          options: [
            'Only on Mondays',
            'CLI has no permission settings at all',
            'True—they share one identical file',
            'False—Antigravity App and Antigravity CLI store permission rules separately',
          ],
          correctIndex: 3,
          explanation:
            'Antigravity App and Antigravity CLI (`~/.gemini/antigravity-cli/settings.json`) maintain separate rule stores.',
        },
      },
      {
        id: 'm12-q5',
        sectionId: 'm12-s4',
        prompt:
          'Which combination of Antigravity slash commands interviews you to clarify requirements and drafts a reviewable plan BEFORE editing any code?',
        options: [
          '`/plan /grill-me`',
          '`/compact /theme`',
          '`/usage /credits`',
          '`/turbo /delete`',
        ],
        correctIndex: 0,
        explanation:
          'Combining `/plan /grill-me` runs a focused design interview and produces a structured plan for approval before any edits happen.',
        retryVariant: {
          prompt:
            'What is the `/btw` slash command designed for during an active Antigravity conversation?',
          options: [
            'Erasing all project files',
            'Asking a quick side question in a read-only fork without interrupting the agent or cluttering the main conversation history',
            'Deploying code straight to production',
            'Enabling Turbo mode permanently',
          ],
          correctIndex: 1,
          explanation:
            '`/btw` lets you ask quick out-of-band questions cleanly without polluting the main session context.',
        },
      },
    ],
  },
];
