import fs from 'node:fs';
import path from 'node:path';

const FEATURES_DIR = path.resolve(process.cwd(), 'features');
const TEST_ROOTS = [
  path.resolve(process.cwd(), 'packages/shared/src'),
  path.resolve(process.cwd(), 'server/src'),
  path.resolve(process.cwd(), 'client/src'),
  path.resolve(process.cwd(), 'e2e/tests'),
];

function collectScenarios(dir) {
  const scenarios = [];
  for (const entry of fs.readdirSync(dir).sort()) {
    if (!entry.endsWith('.feature')) continue;
    const text = fs.readFileSync(path.join(dir, entry), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*Scenario:\s+(.+?)\s*$/);
      if (match) scenarios.push(match[1]);
    }
  }
  return scenarios;
}

function collectTestContents(dir) {
  if (!fs.existsSync(dir)) return '';
  let combined = '';
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      combined += `\n${collectTestContents(full)}`;
    } else if (/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) {
      combined += `\n${fs.readFileSync(full, 'utf8')}`;
    }
  }
  return combined;
}

const scenarios = collectScenarios(FEATURES_DIR);
if (scenarios.length === 0) {
  console.error('No BDD scenarios found in features/*.feature');
  process.exit(1);
}

const allTests = TEST_ROOTS.map(collectTestContents).join('\n');
const missing = scenarios.filter((title) => !allTests.includes(title));

if (missing.length > 0) {
  console.error('Missing automated test traceability for BDD scenario(s):');
  for (const title of missing) {
    console.error(`  - ${title}`);
  }
  process.exit(1);
}

console.log(
  `✓ BDD traceability OK: all ${scenarios.length} scenario(s) linked to automated tests.`
);
