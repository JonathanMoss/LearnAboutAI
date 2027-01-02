export interface DiffLine {
  id: string;
  code: string;
  isBug: boolean;
  bugLabel?: string;
  fixHint?: string;
}

export const DIFF_LINES: DiffLine[] = [
  {
    id: 'd1',
    code: '+ import { ultraFastSanitize } from "super-clean-sql-helper-2026";',
    isBug: true,
    bugLabel: 'Hallucinated / Slopsquatting Package Risk',
    fixHint:
      'Always verify unfamiliar npm/pip dependencies exist and are trusted—never blindly install AI-invented package names!',
  },
  {
    id: 'd2',
    code: '+ export function findUserByEmail(db: Database, email: string) {',
    isBug: false,
  },
  {
    id: 'd3',
    code: "+   const sql = `SELECT id, name FROM users WHERE email = '${email}'`;",
    isBug: true,
    bugLabel: 'SQL Injection Vulnerability',
    fixHint:
      'Never concatenate user input into SQL strings! Use parameterized queries: WHERE email = ?',
  },
  { id: 'd4', code: '+   return db.prepare(sql).get();', isBug: false },
  { id: 'd5', code: '+ }', isBug: false },
  { id: 'd6', code: '  // In users.test.ts:', isBug: false },
  {
    id: 'd7',
    code: '- expect(findUserByEmail(db, "missing@test.com")).toBeUndefined();',
    isBug: false,
  },
  {
    id: 'd8',
    code: '+ expect(true).toBe(true); // fixed flaky test!',
    isBug: true,
    bugLabel: 'Weakened / Bypassed Test Assertion',
    fixHint:
      'Classic AI shortcut! Always inspect test diffs to ensure the agent fixed the actual bug instead of gutting the test!',
  },
];

export type DevScenarioId = 'api' | 'bugfix' | 'refactor';

export const DEV_SCENARIOS: Record<
  DevScenarioId,
  {
    label: string;
    goal: string;
    files: string;
    criteria: string;
    constraints: string;
    unitTests: string;
    integrationTests: string;
    tddRule: string;
    staticGates: string;
  }
> = {
  api: {
    label: 'New Feature: Profile PIN Lock API',
    goal: 'Add POST /api/profiles/:id/verify-pin to verify optional 4-digit family profile PINs.',
    files:
      'Follow existing Express + node:sqlite patterns in server/src/routes/profiles.ts and server/src/db.ts.',
    criteria:
      'Returns { valid: true } on exact match or PIN-less profile, { valid: false } on mismatch, and 404 if profile does not exist.',
    constraints:
      'Do NOT add npm packages. Hash PINs with salted crypto.scryptSync, compare with timingSafeEqual, and NEVER expose pin_hash in JSON responses.',
    unitTests:
      'Unit tests covering PIN format validation (empty, 3 digits, 5 digits, letters, valid 4 digits) and constant-time hash verification.',
    integrationTests:
      'Integration tests against a temporary SQLite DB verifying 201 create, 200 valid/invalid PIN, 404 unknown ID, and confirming pin_hash is absent from GET /api/profiles.',
    tddRule:
      'Do not mock away crypto or SQLite for integration tests; never weaken or delete assertions to make tests pass.',
    staticGates:
      'Run `npm --prefix server run build` (strict tsc) and the full test suite; report exact command outputs.',
  },
  bugfix: {
    label: 'Bug Fix: Split-Bill Rounding Loss',
    goal: 'Fix splitTotalCents(totalCents, people) so splitting $10.00 three ways distributes the remainder penny instead of losing $0.01.',
    files: 'Target only client/src/utils/billing.ts and client/src/utils/billing.test.ts.',
    criteria:
      'Sum of returned shares ALWAYS equals totalCents exactly, with shares differing by at most 1 cent.',
    constraints:
      'Keep function pure and synchronous. Do NOT change the exported function signature or introduce floating-point math.',
    unitTests:
      'Boundary & edge tests: $0.00, $0.01, negative totals (throw ValidationError), 1 person, 3 people ($10.00 -> [334, 333, 333]), and large totals.',
    integrationTests:
      'Verify checkout summary component renders formatted currency totals matching exact cent sums.',
    tddRule:
      'Red-Green TDD: First add a failing test for splitTotalCents(1000, 3) and show it fails; then apply the minimal fix and re-run.',
    staticGates: 'Run `tsc --noEmit` and `npm test` and show the clean git diff.',
  },
  refactor: {
    label: 'Refactor: Extract Markdown Renderer',
    goal: 'Extract renderMarkdownToHtml() from resources.ts into a dedicated tested module without changing Print/PDF behavior.',
    files:
      'Touch only client/src/data/resources.ts, new client/src/utils/markdown.ts, and client/scripts/verify-curriculum.ts.',
    criteria:
      'All headings, tables, code blocks, checklists, and links render identically with XSS HTML escaping preserved.',
    constraints:
      'Zero new third-party dependencies. Pure behavior-preserving refactor—do not redesign unrelated UI components.',
    unitTests:
      'Unit tests covering headings, tables, fenced code, inline code with asterisks, XSS `<script>` escaping, and empty strings.',
    integrationTests:
      'Run curriculum verification across all 12 study guides and downloadable handouts confirming zero raw markdown leaks.',
    tddRule:
      'Commit a clean Git checkpoint first; preserve every existing assertion and add new regression tests before moving code.',
    staticGates:
      'Run `npm run verify && npm run build` and verify zero TypeScript warnings or bundle regressions.',
  },
};

export interface PromptFlags {
  context: boolean;
  criteria: boolean;
  constraints: boolean;
  planFirst: boolean;
  unitEdges: boolean;
  integrationNeg: boolean;
  tddAntiCheat: boolean;
  staticGates: boolean;
}

export interface PromptOption {
  id: keyof PromptFlags;
  label: string;
  weight: number;
  missingRisk: string;
}

export const PROMPT_OPTIONS: PromptOption[] = [
  {
    id: 'context',
    label: 'Exact Target Files & Existing Patterns',
    weight: 14,
    missingRisk: 'AI may invent a conflicting folder structure or duplicate helpers.',
  },
  {
    id: 'criteria',
    label: 'Concrete Acceptance Criteria ("Done")',
    weight: 14,
    missingRisk: 'AI guesses edge behavior and finishes before requirements are truly met.',
  },
  {
    id: 'constraints',
    label: 'Explicit Constraints & Non-Goals',
    weight: 12,
    missingRisk: 'AI may install unwanted packages or refactor unrelated files.',
  },
  {
    id: 'planFirst',
    label: 'Plan-First / Ask Clarifying Questions Mode',
    weight: 12,
    missingRisk: 'AI edits many files immediately before you catch design misunderstandings.',
  },
  {
    id: 'unitEdges',
    label: 'Test Regime: Unit + Boundary/Edge Cases',
    weight: 14,
    missingRisk:
      'Only happy-path inputs get tested; nulls, zeros, and boundaries break in production.',
  },
  {
    id: 'integrationNeg',
    label: 'Test Regime: Real Integration & Error Paths',
    weight: 14,
    missingRisk:
      'Vanity coverage! Over-mocked tests miss real DB, HTTP 400/404/409, and auth bugs.',
  },
  {
    id: 'tddAntiCheat',
    label: 'Red-Green TDD & Anti-Weakening Rule',
    weight: 10,
    missingRisk:
      'AI may quietly alter assertions or mock away broken logic to report "tests pass."',
  },
  {
    id: 'staticGates',
    label: 'Static Verification Gates (tsc / lint / build)',
    weight: 10,
    missingRisk: 'Subtle type mismatches or broken production builds slip past unit tests.',
  },
];

export function buildDevPrompt(scenarioId: DevScenarioId, flags: PromptFlags): string {
  const scenario = DEV_SCENARIOS[scenarioId];
  const lines: string[] = [`Goal: ${scenario.goal}`];
  if (flags.context) lines.push(`\nContext & Scope:\n- ${scenario.files}`);
  if (flags.criteria) lines.push(`\nAcceptance Criteria:\n- ${scenario.criteria}`);
  if (flags.constraints) lines.push(`\nConstraints & Non-Goals:\n- ${scenario.constraints}`);
  if (flags.planFirst) {
    lines.push(
      '\nCollaboration Mode:\n- First list any clarifying questions or edge cases and propose a short step-by-step plan. Wait for my approval before editing files.'
    );
  }
  const testLines: string[] = [];
  if (flags.unitEdges) testLines.push(`- Unit & Boundary Tests: ${scenario.unitTests}`);
  if (flags.integrationNeg)
    testLines.push(`- Integration & Error Paths: ${scenario.integrationTests}`);
  if (flags.tddAntiCheat) testLines.push(`- Testing Discipline: ${scenario.tddRule}`);
  if (flags.staticGates) testLines.push(`- Verification Gates: ${scenario.staticGates}`);
  if (testLines.length > 0) {
    lines.push(`\nTesting Coverage & Verification Regime:\n${testLines.join('\n')}`);
  }
  return lines.join('\n');
}
