import { expect, test } from '@playwright/test';

test.describe('LearnAboutAI End-to-End Journeys', () => {
  test('serves /api/health with security headers', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBe(true);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-frame-options']).toBe('DENY');
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe('ok');
  });

  test('manages PIN-protected profiles with 2-step delete confirmation', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Who's learning AI today\?/i })).toBeVisible();

    // Create a PIN-protected profile
    const addBtn = page
      .getByRole('button', { name: /Add Adult \/ Teen Profile|Add Family Member/i })
      .first();
    await addBtn.click();

    await page.getByLabel('Display Name').fill('E2E Parent');
    await page.getByLabel(/Optional 4-Digit PIN/i).fill('2468');
    await page.getByRole('button', { name: 'Create Profile' }).click();

    // Open PIN modal, test wrong PIN, then unlock with right PIN
    await page.locator('button.profile-card-main', { hasText: 'E2E Parent' }).click();
    const pinBox = page.getByLabel('Enter 4-digit profile PIN');
    await pinBox.fill('0000');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await expect(page.getByText(/Incorrect 4-digit PIN/i)).toBeVisible();

    await pinBox.fill('2468');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await expect(page.getByRole('heading', { name: /Welcome back, E2E Parent!/i })).toBeVisible();

    // Switch back to ProfilePicker and delete with 2-step confirmation
    await page.locator('button.profile-pill-btn', { hasText: 'E2E Parent' }).click();
    await page.getByLabel("Edit E2E Parent's profile").click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.getByRole('alert')).toContainText("Delete E2E Parent's profile?");
    await page.getByRole('button', { name: 'Confirm Delete' }).click();
    await expect(page.locator('button.profile-card-main', { hasText: 'E2E Parent' })).toHaveCount(0);
  });

  test('enforces mastery quiz remediation lock (409), unlocks retry variants, and awards mastery badge', async ({
    page,
    request,
  }) => {
    // Seed a fresh profile via API for deterministic E2E flow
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
      await expect(page.getByRole('heading', { name: /Welcome back, E2E Learner!/i })).toBeVisible();

      // Open Module 1 and switch reading depth
      await page.getByRole('button', { name: /Continue: 1\./i }).click();
      await expect(page.getByRole('heading', { level: 1, name: /What is AI & Machine Learning\?/i })).toBeVisible();

      await page.getByRole('button', { name: 'Pro', exact: true }).click();
      await expect(page.getByText(/PRO MODE/i)).toBeVisible();

      // Complete first section and jump to Lab then Quiz
      await page.getByRole('button', { name: /Complete & Next Section/i }).click();
      await page.getByRole('button', { name: /Interactive Lab/i }).click();
      await expect(page.getByRole('button', { name: /Ready for Mastery Quiz/i })).toBeVisible();
      await page.getByRole('button', { name: /Ready for Mastery Quiz/i }).click();

      // Answer every question with option 0 (guarantees at least one miss on Module 1)
      const questionBlocks = page.locator('fieldset.question-block');
      const qCount = await questionBlocks.count();
      expect(qCount).toBeGreaterThanOrEqual(5);
      for (let i = 0; i < qCount; i++) {
        await questionBlocks.nth(i).locator('input[type="radio"]').first().click();
      }
      await page.getByRole('button', { name: 'Submit Mastery Quiz' }).click();
      await expect(page.getByText(/Let's Review Missed Concepts!/i)).toBeVisible();

      // Verify backend enforces HTTP 409 lock before review
      const lockedRes = await request.post(`/api/progress/${profile.id}/quiz`, {
        data: { moduleId: 'm1', score: 5, total: 5, missedSections: [], missedQuestionIds: [] },
      });
      expect(lockedRes.status()).toBe(409);

      // Review flagged sections sequentially, waiting for each API save to update state
      await page.getByRole('button', { name: /Start Reviewing Flagged Material/i }).click();
      const confirmBtn = page.getByRole('button', { name: /Confirm Section Reviewed & Continue/i });
      for (let guard = 0; guard < 6; guard++) {
        if (await page.getByText(/Fresh Variant Questions/i).isVisible()) {
          break;
        }
        await expect(confirmBtn).toBeVisible();
        await Promise.all([
          page.waitForResponse(
            (res) => res.url().includes(`/api/progress/${profile.id}/section`) && res.status() === 200
          ),
          confirmBtn.click(),
        ]);
      }

      await expect(page.getByText(/Fresh Variant Questions/i)).toBeVisible();

      // Open Resources hub and verify certificate & downloads render
      await page.getByRole('button', { name: /^Resources$/i }).click();
      await expect(page.getByRole('heading', { name: /Downloadable Family AI Toolkit/i })).toBeVisible();
      await expect(page.getByText(/E2E Learner's Mastery Certificate/i)).toBeVisible();
    } finally {
      const delRes = await request.delete(`/api/profiles/${profile.id}`);
      expect(delRes.ok()).toBe(true);
    }
  });
});
