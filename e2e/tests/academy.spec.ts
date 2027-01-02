import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const M1_RETRY_CORRECT_SNIPPETS = [
  'photos vary wildly in lighting',
  'Reinforcement Learning',
  'truly generalizes to new, unseen examples',
  'inherits those gaps and biases',
  'curved ring or spiral pattern',
];

async function expectNoSeriousA11yViolations(page: Page, contextLabel: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  );
  if (severe.length > 0) {
    const summary = severe
      .map(
        (v) =>
          `[${v.impact}] ${v.id}: ${v.help} (${v.nodes
            .map((n) => n.target.join(' '))
            .slice(0, 5)
            .join(', ')})`
      )
      .join('\n');
    throw new Error(`Accessibility violations on ${contextLabel}:\n${summary}`);
  }
}

test.describe('LearnAboutAI End-to-End Journeys', () => {
  test('serves /api/health with security headers', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBe(true);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-frame-options']).toBe('DENY');
    expect(res.headers()['content-security-policy']).toContain("script-src 'self'");
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe('ok');
  });

  test('manages PIN-protected profiles with server enforcement and clean a11y', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Who's learning AI today\?/i })).toBeVisible();
    await expectNoSeriousA11yViolations(page, 'Profile Picker');

    const addBtn = page
      .getByRole('button', { name: /Add Adult \/ Teen Profile|Add Family Member/i })
      .first();
    await addBtn.click();
    await expectNoSeriousA11yViolations(page, 'Profile Form Modal');

    await page.getByLabel('Display Name').fill('E2E Parent');
    await page.getByLabel(/Optional 4-Digit PIN/i).fill('2468');
    await page.getByRole('button', { name: 'Create Profile' }).click();
    await expect(page.locator('button.profile-card-main', { hasText: 'E2E Parent' })).toBeVisible();

    const listRes = await request.get('/api/profiles');
    const { profiles } = (await listRes.json()) as {
      profiles: Array<{ id: string; name: string }>;
    };
    const parentProfile = profiles.find((p) => p.name === 'E2E Parent')!;
    expect(
      (
        await request.patch(`/api/profiles/${parentProfile.id}`, { data: { clearPin: true } })
      ).status()
    ).toBe(401);
    expect((await request.delete(`/api/profiles/${parentProfile.id}`)).status()).toBe(401);

    await page.locator('button.profile-card-main', { hasText: 'E2E Parent' }).click();
    const pinBox = page.getByLabel('Enter 4-digit profile PIN');
    await pinBox.fill('0000');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await expect(page.getByText(/Incorrect 4-digit PIN/i)).toBeVisible();

    await pinBox.fill('2468');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await expect(page.getByRole('heading', { name: /Welcome back, E2E Parent!/i })).toBeVisible();

    await page.locator('button.profile-pill-btn', { hasText: 'E2E Parent' }).click();
    await page.getByLabel("Edit E2E Parent's profile").click();
    await expect(page.getByRole('heading', { name: /Enter PIN for E2E Parent/i })).toBeVisible();
    await page.getByLabel('Enter 4-digit profile PIN').fill('2468');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.getByRole('alert')).toContainText("Delete E2E Parent's profile?");
    await page.getByRole('button', { name: 'Confirm Delete' }).click();
    await expect(page.locator('button.profile-card-main', { hasText: 'E2E Parent' })).toHaveCount(
      0
    );
  });

  test('completes full mastery loop (409 lock, review, UI retry pass, badge, certificate & a11y)', async ({
    page,
    request,
  }) => {
    const created = await request.post('/api/profiles', {
      data: {
        name: 'E2E Learner',
        avatar: 'fox',
        color: '#10b981',
        readingLevel: 'explorer',
        includeCorporate: true,
        includeCoding: true,
        includeAntigravity: true,
      },
    });
    expect(created.status()).toBe(201);
    const { profile } = (await created.json()) as { profile: { id: string } };

    try {
      await page.goto('/');
      await page.locator('button.profile-card-main', { hasText: 'E2E Learner' }).click();
      await expect(
        page.getByRole('heading', { name: /Welcome back, E2E Learner!/i })
      ).toBeVisible();
      await expect(page.getByText(/Recommended first:/i).first()).toBeVisible();
      await expectNoSeriousA11yViolations(page, 'Skill Tree');

      await page.getByRole('button', { name: /Continue: 1\./i }).click();
      await expect(
        page.getByRole('heading', { level: 1, name: /What is AI & Machine Learning\?/i })
      ).toBeVisible();
      await expect(page).toHaveURL(/#\/module\/m1$/);
      await expectNoSeriousA11yViolations(page, 'Module View Section');

      await page.getByRole('button', { name: 'Pro', exact: true }).click();
      await expect(page.getByText(/PRO MODE/i)).toBeVisible();

      await page.getByRole('button', { name: /Complete & Next Section/i }).click();
      await page.getByRole('button', { name: /Interactive Lab/i }).click();
      await expect(page).toHaveURL(/#\/module\/m1\/lab$/);
      await page.reload();
      await expect(page.getByRole('button', { name: /Ready for Mastery Quiz/i })).toBeVisible();
      await expectNoSeriousA11yViolations(page, 'Module Lab');

      await page.getByRole('button', { name: /Ready for Mastery Quiz/i }).click();
      await expect(page).toHaveURL(/#\/module\/m1\/quiz$/);
      await expectNoSeriousA11yViolations(page, 'Module Quiz');

      // Pick guaranteed wrong answer on Q1 and option 0 for the rest
      const questionBlocks = page.locator('fieldset.question-block');
      const qCount = await questionBlocks.count();
      expect(qCount).toBe(5);
      const q1Labels = questionBlocks.nth(0).locator('label.option-choice');
      for (let j = 0; j < (await q1Labels.count()); j++) {
        const text = (await q1Labels.nth(j).textContent()) ?? '';
        if (text.includes('only runs in the cloud')) {
          await q1Labels.nth(j).locator('input[type="radio"]').click();
          break;
        }
      }
      for (let i = 1; i < qCount; i++) {
        await questionBlocks.nth(i).locator('input[type="radio"]').first().click();
      }
      await page.getByRole('button', { name: 'Submit Mastery Quiz' }).click();
      await expect(page.getByText(/Let's Review Missed Concepts!/i)).toBeVisible();

      // Verify backend rejects forged score (400) and enforces atomic 409 lock
      expect(
        (
          await request.post(`/api/progress/${profile.id}/quiz`, {
            data: { moduleId: 'm1', score: 5, total: 5 },
          })
        ).status()
      ).toBe(400);
      expect(
        (
          await request.post(`/api/progress/${profile.id}/quiz`, {
            data: {
              moduleId: 'm1',
              answers: { 'm1-q1': 0, 'm1-q2': 0, 'm1-q3': 0, 'm1-q4': 0, 'm1-q5': 0 },
            },
          })
        ).status()
      ).toBe(409);

      // Review all flagged sections sequentially
      await page.getByRole('button', { name: /Start Reviewing Flagged Material/i }).click();
      const confirmBtn = page.getByRole('button', { name: /Confirm Section Reviewed & Continue/i });
      for (let guard = 0; guard < 6; guard++) {
        if (await page.getByText(/Fresh Variant Questions/i).isVisible()) break;
        await expect(confirmBtn).toBeVisible();
        await Promise.all([
          page.waitForResponse(
            (res) =>
              res.url().includes(`/api/progress/${profile.id}/section`) && res.status() === 200
          ),
          confirmBtn.click(),
        ]);
      }
      await expect(page.getByText(/Fresh Variant Questions/i)).toBeVisible();

      // Pass the retry quiz completely through the UI (matching shuffled option text)
      for (let i = 0; i < 5; i++) {
        const labels = questionBlocks.nth(i).locator('label.option-choice');
        const labelCount = await labels.count();
        let matched = false;
        for (let j = 0; j < labelCount; j++) {
          const text = (await labels.nth(j).textContent()) ?? '';
          if (M1_RETRY_CORRECT_SNIPPETS.some((snippet) => text.includes(snippet))) {
            await labels.nth(j).locator('input[type="radio"]').click();
            matched = true;
            break;
          }
        }
        expect(matched).toBe(true);
      }
      await page.getByRole('button', { name: 'Submit Mastery Quiz' }).click();
      await expect(page.getByText(/Mastery Unlocked!/i)).toBeVisible();

      await page.getByRole('button', { name: /Back to Skill Tree/i }).click();
      await expect(page.getByText(/1 of 12 Modules Mastered/i)).toBeVisible();

      // Resources Hub + axe scan + Certificate download
      await page.getByRole('button', { name: /^Resources$/i }).click();
      await expect(
        page.getByRole('heading', { name: /Downloadable Family AI Toolkit/i })
      ).toBeVisible();
      await expectNoSeriousA11yViolations(page, 'Resources Hub');

      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /Download Certificate/i }).click(),
      ]);
      expect(download.suggestedFilename()).toContain('LearnAboutAI-Certificate-e2e-learner.svg');

      // Family Progress Dashboard + axe scan
      await page.getByRole('button', { name: /^Family$/i }).click();
      await expect(page.getByRole('heading', { name: /Family Progress Dashboard/i })).toBeVisible();
      await expect(page).toHaveURL(/#\/family$/);
      await expectNoSeriousA11yViolations(page, 'Family Dashboard');
    } finally {
      const delRes = await request.delete(`/api/profiles/${profile.id}`);
      expect(delRes.ok()).toBe(true);
    }
  });

  test('serves PWA manifest and service worker assets', async ({ request }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as { name: string; display: string };
    expect(manifest.name).toContain('LearnAboutAI');
    expect(manifest.display).toBe('standalone');

    const swRes = await request.get('/sw.js');
    expect(swRes.status()).toBe(200);
    expect(await swRes.text()).toContain('learnai-shell-v1');
  });

  test('renders cleanly on mobile viewport (390x844) without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Who's learning AI today\?/i })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
  });
});
