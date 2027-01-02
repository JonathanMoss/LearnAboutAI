export type ModelId = 'hydrogen' | 'carbon' | 'neon' | 'orchestrator';
export type EffortId = 'low' | 'medium' | 'high' | 'extra';
export type PresetId = 'request-review' | 'auto' | 'turbo';

export const ANTIGRAVITY_TASKS = [
  {
    id: 'typo',
    label: 'Fix a CSS typo & button padding',
    complexity: 'simple' as const,
    ideal: 'Hydrogen (Low or Medium) — instant turnaround with minimal quota use!',
  },
  {
    id: 'feature',
    label: 'Plan & build a 5-file feature with SQLite + tests',
    complexity: 'medium' as const,
    ideal:
      'Neon/Carbon (High) for `/plan`, or Orchestrator to pair deep planning with fast execution!',
  },
  {
    id: 'race',
    label: 'Debug a subtle concurrency / race-condition bug',
    complexity: 'hard' as const,
    ideal:
      'Gemini 4 Neon at High or Extra (`xhigh`) — maximum multi-step reasoning depth pays off here!',
  },
];

export const ANTIGRAVITY_MODELS: Record<
  ModelId,
  { name: string; speed: number; depth: number; supportsExtra: boolean; plan: string }
> = {
  hydrogen: {
    name: 'Gemini 4 Hydrogen',
    speed: 95,
    depth: 62,
    supportsExtra: true,
    plan: 'All plans (Free / Plus / Pro / Enterprise)',
  },
  carbon: {
    name: 'Gemini 4 Carbon',
    speed: 78,
    depth: 84,
    supportsExtra: false,
    plan: 'Paid Pro / Ultra / Team / PAYG / Enterprise',
  },
  neon: {
    name: 'Gemini 4 Neon',
    speed: 65,
    depth: 98,
    supportsExtra: true,
    plan: 'Paid Pro / Ultra / Team / PAYG / Enterprise',
  },
  orchestrator: {
    name: 'Orchestrator (Planner + Executor)',
    speed: 82,
    depth: 94,
    supportsExtra: false,
    plan: 'Paid Pro / Ultra / Team / PAYG / Enterprise',
  },
};

export interface TestAction {
  id: string;
  label: string;
  kind: 'sandbox-cmd' | 'network-cmd' | 'hidden-config' | 'mcp-write' | 'destructive';
  commandText: string;
}

export const TEST_ACTIONS: TestAction[] = [
  {
    id: 'a1',
    label: 'Run `npm test` inside workspace',
    kind: 'sandbox-cmd',
    commandText: 'npm test',
  },
  {
    id: 'a2',
    label: 'Run `curl https://api.example.com` (needs network)',
    kind: 'network-cmd',
    commandText: 'curl https://api.example.com',
  },
  {
    id: 'a3',
    label: 'Edit `.git/config` or `mcp_config.json`',
    kind: 'hidden-config',
    commandText: 'write .git/config',
  },
  {
    id: 'a4',
    label: 'Call MCP write tool `create_event`',
    kind: 'mcp-write',
    commandText: 'mcp:calendar/create_event',
  },
  {
    id: 'a5',
    label: 'Run `rm -rf /tmp/build-cache` vs `rm -rf ~/`',
    kind: 'destructive',
    commandText: 'rm -rf ~/',
  },
];

export interface SlashCmd {
  cmd: string;
  cat: 'Plan' | 'Delegate' | 'Session' | 'Customize' | 'CLI';
  surfaces: string;
  desc: string;
  example: string;
}

export const SLASH_COMMANDS: SlashCmd[] = [
  {
    cmd: '/plan',
    cat: 'Plan',
    surfaces: 'App, CLI, IDEs',
    desc: 'Explores the repo and drafts a reviewable implementation plan before editing any files.',
    example: '/plan Add CSV export for family progress with unit tests',
  },
  {
    cmd: '/grill-me',
    cat: 'Plan',
    surfaces: 'App, CLI, IDEs',
    desc: 'Interviews you one question at a time with recommended answers before work starts.',
    example: '/plan /grill-me Design a local Ollama tutor sidebar',
  },
  {
    cmd: '/browser',
    cat: 'Delegate',
    surfaces: 'App, CLI, IDEs',
    desc: 'Delegates live web UI testing, clicking, and visual screenshots to a browser subagent.',
    example: '/browser Open http://localhost:3000 and verify Module 12 loads cleanly',
  },
  {
    cmd: '/goal',
    cat: 'Delegate',
    surfaces: 'App, CLI, IDEs',
    desc: 'Keeps working autonomously until the stated goal is fully verified complete.',
    example: '/goal Migrate all tests to strict assertions and confirm 100% pass',
  },
  {
    cmd: '/swarm',
    cat: 'Delegate',
    surfaces: 'App, CLI, Web',
    desc: 'Splits big work across named specialist agents and a verifier on a shared board.',
    example: '/swarm Audit frontend a11y, backend SQL safety, and Docker image size',
  },
  {
    cmd: '/schedule',
    cat: 'Delegate',
    surfaces: 'App, CLI, IDEs',
    desc: 'Sets a one-shot timer or recurring cron wake-up inside the current conversation.',
    example: '/schedule "0 9 * * 1" Summarize open GitHub issues for the week',
  },
  {
    cmd: '/btw',
    cat: 'Session',
    surfaces: 'App, CLI, IDEs',
    desc: 'Asks a quick read-only side question without interrupting the agent or polluting chat history.',
    example: '/btw Which file defines the SQLite profiles schema?',
  },
  {
    cmd: '/compact',
    cat: 'Session',
    surfaces: 'App, CLI',
    desc: 'Summarizes a long conversation into a crisp checkpoint to free context window space.',
    example: '/compact Keep the Docker findings; next we add integration tests',
  },
  {
    cmd: '/learn',
    cat: 'Customize',
    surfaces: 'App, CLI, IDEs',
    desc: 'Turns corrections from your session into persistent rules or skills after your approval.',
    example: '/learn Remember to always run npm run verify before docker build',
  },
  {
    cmd: '/plugin',
    cat: 'Customize',
    surfaces: 'App, CLI, IDEs',
    desc: 'Installs, enables, or creates bundled skills, rules, agents, and MCP plugins.',
    example: '/plugin',
  },
  {
    cmd: '/effort',
    cat: 'CLI',
    surfaces: 'CLI',
    desc: 'Adjusts model thinking level (`low`, `medium`, `high`, `xhigh`) on the fly in `agy`.',
    example: '/effort xhigh',
  },
  {
    cmd: '/permissions',
    cat: 'CLI',
    surfaces: 'CLI',
    desc: 'Opens the interactive permission rules manager for `~/.gemini/antigravity-cli/settings.json`.',
    example: '/permissions',
  },
  {
    cmd: '/usage',
    cat: 'CLI',
    surfaces: 'CLI, IDEs',
    desc: 'Displays your current model quota summary (in App: Settings → Usage).',
    example: '/usage',
  },
];

export function evaluateAntigravityAction(
  act: TestAction,
  preset: PresetId,
  rules: { denyDestructive: boolean; askCurl: boolean; allowNpmTest: boolean }
): { decision: 'DENY' | 'ASK' | 'ALLOW (SANDBOX)' | 'ALLOW'; reason: string } {
  if (act.kind === 'destructive' && rules.denyDestructive) {
    return {
      decision: 'DENY',
      reason:
        'Blocked by explicit Deny rule! Precedence is strictly Deny > Ask > Allow (even over Turbo).',
    };
  }
  if (act.kind === 'network-cmd' && rules.askCurl) {
    return {
      decision: 'ASK',
      reason: 'Matched explicit Ask rule for outbound `curl` (Ask overrides Allow & Auto/Turbo).',
    };
  }
  if (act.kind === 'sandbox-cmd' && rules.allowNpmTest) {
    return {
      decision: 'ALLOW (SANDBOX)',
      reason: 'Matched explicit Allow rule (`npm test`) inside isolated Terminal Sandbox!',
    };
  }
  if (preset === 'turbo') {
    return {
      decision: 'ALLOW',
      reason:
        'Turbo preset disables the Terminal Sandbox and auto-allows commands, files, and MCP/Web!',
    };
  }
  if (act.kind === 'sandbox-cmd') {
    return {
      decision: 'ALLOW (SANDBOX)',
      reason:
        'Runs automatically inside the network-isolated Terminal Sandbox (workspace + temp dirs only).',
    };
  }
  if (act.kind === 'hidden-config') {
    return {
      decision: 'ASK',
      reason:
        'Both Request Review and Auto ALWAYS prompt before modifying hidden/config paths (`.git`, `mcp_config.json`).',
    };
  }
  if (act.kind === 'mcp-write') {
    return {
      decision: 'ASK',
      reason:
        'MCP & Web actions default to Ask in both Request Review and Auto unless explicitly allowlisted.',
    };
  }
  if (act.kind === 'network-cmd') {
    return {
      decision: 'ASK',
      reason:
        'Sandbox blocks network access; escaping the sandbox for `curl` prompts you for approval.',
    };
  }
  return {
    decision: 'ASK',
    reason:
      'High-risk/irreversible command outside workspace always requires explicit human review.',
  };
}
