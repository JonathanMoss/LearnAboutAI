export interface AgentStep {
  phase: 'PLAN' | 'ACT' | 'OBSERVE' | 'REFLECT' | 'APPROVAL' | 'DONE';
  title: string;
  detail: string;
  payload?: string;
}

export interface AgentScenario {
  id: string;
  title: string;
  goal: string;
  steps: AgentStep[];
}

export const AGENT_SCENARIOS: AgentScenario[] = [
  {
    id: 'picnic',
    title: 'Family Saturday Outing (Weather Recovery)',
    goal: 'User: "Plan a fun Saturday afternoon outing for our family of 4 and reserve tickets if needed."',
    steps: [
      {
        phase: 'PLAN',
        title: 'Break Goal into Checkable Steps',
        detail:
          'First check the family calendar for free hours, then inspect Saturday weather before picking an outdoor vs. indoor venue.',
      },
      {
        phase: 'ACT',
        title: 'Call Read-Only Tool: get_weather("Saturday")',
        detail: 'Agent invokes the weather API rather than guessing from training data.',
        payload: 'tool: get_weather({ day: "Saturday", location: "Home" })',
      },
      {
        phase: 'OBSERVE',
        title: 'Tool Returned Unexpected Result!',
        detail: 'Forecast shows 85% chance of heavy thunderstorms & wind gusts from 1 PM to 6 PM.',
        payload: '{ rain_chance: 0.85, alert: "Thunderstorm Advisory", temp_c: 14 }',
      },
      {
        phase: 'REFLECT',
        title: 'Adapt Plan Mid-Flight',
        detail:
          'Outdoor botanical picnic would be miserable! Pivot to indoor Science Discovery Museum and verify opening hours & family pass pricing.',
      },
      {
        phase: 'ACT',
        title: 'Call Tool: check_venue("Science Museum")',
        detail: 'Confirmed open 10 AM–6 PM with interactive robotics exhibit; 4 tickets = $48.',
        payload: '{ open: true, exhibit: "Robotics Alive!", price_total: 48 }',
      },
      {
        phase: 'APPROVAL',
        title: 'Human-in-the-Loop Gate (Payment / Booking)',
        detail:
          'Purchasing tickets spends real money! The agent pauses and asks the parent to approve before charging any card.',
      },
      {
        phase: 'DONE',
        title: 'Mission Complete Safely',
        detail:
          'Approved! Agent confirms the reservation and adds the Science Museum outing + rainy-day reminder to the family calendar.',
      },
    ],
  },
  {
    id: 'bugfix',
    title: 'Coding Agent (Test-Driven Error Recovery)',
    goal: 'User: "Fix the family allowance calculator so 3-way splits never lose a penny."',
    steps: [
      {
        phase: 'PLAN',
        title: 'Reproduce Before Editing',
        detail:
          'Locate `splitAllowance.ts`, run existing unit tests, and add a failing test for splitting $10.00 three ways.',
      },
      {
        phase: 'ACT',
        title: 'Run Tool: run_tests("splitAllowance.test.ts")',
        detail: 'Executes test suite in sandboxed terminal.',
        payload: 'FAIL: expected sum($10.00) got $9.99 (floating-point rounding dropped $0.01)',
      },
      {
        phase: 'OBSERVE',
        title: 'Root Cause Confirmed',
        detail:
          'Observed exact failure: `Math.floor(1000 / 3) * 3 = 999` cents, discarding the remainder cent.',
      },
      {
        phase: 'REFLECT',
        title: 'Design Minimal Fix',
        detail:
          'Compute in integer cents and distribute the remainder penny cleanly across the first `remainder` recipients.',
      },
      {
        phase: 'ACT',
        title: 'Patch File & Re-Run Test Suite',
        detail: 'Applies 6-line diff and runs full tests + TypeScript typecheck.',
        payload: 'PASS: 14/14 tests passed • tsc --noEmit: 0 errors',
      },
      {
        phase: 'APPROVAL',
        title: 'Human Code Review Before Merge',
        detail:
          'Agent presents the concise git diff and test output for human review before committing.',
      },
      {
        phase: 'DONE',
        title: 'Verified Fix Ready!',
        detail: 'Clean, tested, human-reviewed fix shipped without breaking any other calculation.',
      },
    ],
  },
];

export const AGENT_LANDSCAPE = [
  {
    name: 'ChatGPT / Gemini / Claude (Consumer & Research)',
    category: 'General & Deep Research',
    pros: 'Zero setup, frontier reasoning, Deep Research, web/workspace connectors, image/voice modes',
    cons: 'Cloud privacy limits on free/personal tiers; usage caps during heavy sessions',
    cost: 'Free tier • ~$20/mo Standard • ~$100–$200/mo Heavy Pro',
  },
  {
    name: 'Perplexity',
    category: 'Search & Citation Agent',
    pros: 'Fast live web synthesis with inline clickable source links for fact-checking',
    cons: 'Not designed for editing local files or running terminal commands',
    cost: 'Free tier • ~$20/mo Pro',
  },
  {
    name: 'Antigravity / Claude Code / OpenAI Codex',
    category: 'Autonomous Coding Agents',
    pros: 'Reads whole repos, edits multi-file diffs, runs tests/Docker, MCP & browser tools',
    cons: 'Long autonomous runs consume significant token quotas; requires code review & Git checkpoints',
    cost: 'Included in AI plans (~$20–$200/mo) or Pay-As-You-Go API',
  },
  {
    name: 'Cursor / GitHub Copilot',
    category: 'IDE Coding Copilots & Agents',
    pros: 'Tight inline editor autocomplete + agent mode right inside VS Code workflow',
    cons: 'Tied to IDE workflow; premium model requests can hit monthly allowances',
    cost: 'Free starter • ~$10–$40/mo Pro • Enterprise seats',
  },
  {
    name: 'Cline / Aider / OpenCode + Ollama',
    category: 'Open-Source & Local Coding Agents',
    pros: 'Bring-your-own API key or 100% local $0/token models; open source & private',
    cons: 'Requires setup; smaller local models struggle on complex multi-file debugging',
    cost: '$0/token local (your hardware + power) or raw API usage',
  },
  {
    name: 'Home Assistant Assist + n8n Workflows',
    category: 'Smart Home & Automation Agents',
    pros: 'Predictable deterministic triggers + private local voice/home control on your server',
    cons: 'Initial home-lab setup effort; keep hard safety bounds on physical devices',
    cost: 'Free open-source self-hosted (optional cloud API if desired)',
  },
];

export function calculateAgentCost(
  turns: number,
  contextTokensK: number,
  tier: 'local' | 'budget' | 'frontier',
  promptCache: boolean
) {
  const totalInputM = (turns * contextTokensK * 0.65) / 1000;
  const totalOutputM = (turns * 0.6) / 1000;
  const rates =
    tier === 'local'
      ? { inPerM: 0, outPerM: 0, label: 'Local Home Lab (Ollama)' }
      : tier === 'budget'
        ? { inPerM: 0.35, outPerM: 1.5, label: 'Fast Cloud Model (Flash / Mini class)' }
        : { inPerM: 3.0, outPerM: 15.0, label: 'Frontier Reasoning Model (Pro / Opus class)' };
  const cacheMultiplier = promptCache ? 0.25 : 1.0;
  const estCost = totalInputM * rates.inPerM * cacheMultiplier + totalOutputM * rates.outPerM;
  return {
    totalInputK: Math.round(totalInputM * 1000),
    totalOutputK: Math.round(totalOutputM * 1000),
    estCost,
    label: rates.label,
  };
}
